from pathlib import Path

from fastapi.testclient import TestClient


def test_root_serves_exported_index(tmp_path: Path, client: TestClient) -> None:
    (tmp_path / "static" / "index.html").write_text("<h1>Example export</h1>", encoding="utf-8")
    response = client.get("/")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    assert response.text == "<h1>Example export</h1>"


def test_health_returns_json(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
