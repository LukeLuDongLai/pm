from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


def test_login_sets_signed_cookie_and_logout_clears_session(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path)) as client:
        assert client.get("/api/auth/session").status_code == 401
        response = client.post("/api/auth/login", json={"username": "user", "password": "password"})
        assert response.status_code == 200
        assert response.json() == {"username": "user"}
        cookie = response.headers["set-cookie"].lower()
        assert "httponly" in cookie
        assert "samesite=lax" in cookie
        assert client.get("/api/auth/session").json() == {"username": "user"}

        assert client.post("/api/auth/logout").status_code == 204
        assert client.cookies.get("session") is None
        assert client.get("/api/auth/session").status_code == 401


def test_invalid_credentials_do_not_set_session(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path)) as client:
        response = client.post("/api/auth/login", json={"username": "user", "password": "wrong"})
        assert response.status_code == 401
        assert "set-cookie" not in response.headers
        assert client.get("/api/auth/session").status_code == 401


def test_tampered_session_cookie_is_rejected(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path)) as client:
        response = client.post("/api/auth/login", json={"username": "user", "password": "password"})
        signed = response.cookies["session"]
        client.cookies.clear()
        client.cookies.set("session", signed + "tampered")
        assert client.get("/api/auth/session").status_code == 401
