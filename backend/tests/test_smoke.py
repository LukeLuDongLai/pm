from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


def test_root_serves_exported_index(tmp_path: Path) -> None:
    (tmp_path / "index.html").write_text("<h1>Example export</h1>", encoding="utf-8")

    with TestClient(create_app(tmp_path)) as client:
        response = client.get("/")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    assert response.text == "<h1>Example export</h1>"


def test_health_returns_json(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path)) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
