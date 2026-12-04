import json
from io import BytesIO
from urllib.error import HTTPError, URLError

import pytest

from app import openrouter

MESSAGES = [{"role": "user", "content": "2+2"}]


@pytest.fixture(autouse=True)
def openrouter_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.delenv("OPENROUTER_MODEL", raising=False)


@pytest.mark.parametrize("structured", [False, True])
def test_chat_completion(monkeypatch: pytest.MonkeyPatch, structured: bool) -> None:
    schema = None
    model = "openrouter/free"
    content = "4"
    if structured:
        monkeypatch.setenv("OPENROUTER_MODEL", "example/model:free")
        model = "example/model:free"
        schema = {"name": "answer", "strict": True, "schema": {"type": "object"}}
        content = '{"answer": 4}'

    def respond(request, *, timeout):
        assert request.full_url == "https://openrouter.ai/api/v1/chat/completions"
        assert request.get_method() == "POST"
        assert request.get_header("Authorization") == "Bearer test-key"
        assert request.get_header("Content-type") == "application/json"
        assert timeout == 30
        expected = {"model": model, "messages": MESSAGES}
        if structured:
            expected["response_format"] = {"type": "json_schema", "json_schema": schema}
            expected["provider"] = {"require_parameters": True}
        assert json.loads(request.data) == expected
        reply = {"model": "example/model:free", "choices": [{"message": {"content": content}}]}
        return BytesIO(json.dumps(reply).encode())

    monkeypatch.setattr(openrouter, "urlopen", respond)

    assert openrouter.chat_completion(MESSAGES, json_schema=schema) == openrouter.ChatCompletion(
        content=content, model="example/model:free"
    )


def test_missing_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("OPENROUTER_API_KEY")

    with pytest.raises(openrouter.OpenRouterError, match="Set OPENROUTER_API_KEY"):
        openrouter.chat_completion(MESSAGES)


@pytest.mark.parametrize(
    ("error", "message"),
    [
        (TimeoutError(), "request timed out"),
        (URLError("connection failed"), "Could not reach OpenRouter"),
        (HTTPError("", 401, "Unauthorized", {}, BytesIO(b"test-key")), "HTTP 401"),
        (HTTPError("", 429, "Too many requests", {}, BytesIO(b"")), "HTTP 429"),
    ],
)
def test_request_failures(monkeypatch: pytest.MonkeyPatch, error: Exception, message: str) -> None:
    def fail(*args, **kwargs):
        raise error

    monkeypatch.setattr(openrouter, "urlopen", fail)

    with pytest.raises(openrouter.OpenRouterError, match=message) as exc_info:
        openrouter.chat_completion(MESSAGES)
    assert "test-key" not in str(exc_info.value)


@pytest.mark.parametrize(
    ("body", "message"),
    [
        (b"not JSON", "invalid response"),
        (b'{"choices": []}', "invalid response"),
        (b'{"error": {"message": "test-key"}}', "reported an error"),
        (b'{"choices": [{"finish_reason": "error"}]}', "reported an error"),
    ],
)
def test_response_failures(monkeypatch: pytest.MonkeyPatch, body: bytes, message: str) -> None:
    monkeypatch.setattr(openrouter, "urlopen", lambda *args, **kwargs: BytesIO(body))

    with pytest.raises(openrouter.OpenRouterError, match=message) as exc_info:
        openrouter.chat_completion(MESSAGES)
    assert "test-key" not in str(exc_info.value)
