import json
from dataclasses import dataclass
from http.client import HTTPException
from os import environ
from typing import Any
from urllib.error import HTTPError
from urllib.request import Request, urlopen

CHAT_COMPLETIONS_URL = "https://openrouter.ai/api/v1/chat/completions"
DEFAULT_MODEL = "openrouter/free"
REQUEST_TIMEOUT_SECONDS = 30


class OpenRouterError(RuntimeError):
    pass


@dataclass(frozen=True)
class ChatCompletion:
    content: str
    model: str


def chat_completion(
    messages: list[dict[str, str]],
    *,
    json_schema: dict[str, Any] | None = None,
) -> ChatCompletion:
    api_key = environ.get("OPENROUTER_API_KEY", "").strip()
    if not api_key:
        raise OpenRouterError("OpenRouter is not configured. Set OPENROUTER_API_KEY.")

    payload: dict[str, Any] = {
        "model": environ.get("OPENROUTER_MODEL", "").strip() or DEFAULT_MODEL,
        "messages": messages,
    }
    if json_schema is not None:
        payload["response_format"] = {"type": "json_schema", "json_schema": json_schema}
        payload["provider"] = {"require_parameters": True}

    request = Request(
        CHAT_COMPLETIONS_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    request.add_unredirected_header("Authorization", f"Bearer {api_key}")

    try:
        with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            data = json.load(response)
    except HTTPError as error:
        error.close()
        raise OpenRouterError(f"OpenRouter returned HTTP {error.code}.") from None
    except (OSError, HTTPException):
        raise OpenRouterError("Could not reach OpenRouter or the request timed out.") from None
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise OpenRouterError("OpenRouter returned an invalid response.") from None

    if isinstance(data, dict) and data.get("error"):
        raise OpenRouterError("OpenRouter reported an error while generating a reply.")
    try:
        choice = data["choices"][0]
        if choice.get("error") or choice.get("finish_reason") == "error":
            raise OpenRouterError("OpenRouter reported an error while generating a reply.")
        content = choice["message"]["content"]
        model = data["model"]
    except (AttributeError, IndexError, KeyError, TypeError):
        raise OpenRouterError("OpenRouter returned an invalid response.") from None

    if not isinstance(content, str) or not content.strip() or not isinstance(model, str):
        raise OpenRouterError("OpenRouter returned an invalid response.")
    return ChatCompletion(content, model)
