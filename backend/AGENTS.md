# Backend

`app/main.py` defines the FastAPI app factory. Register API routes before the root static mount. The factory serves the Next.js export from `frontend/out`, which the Docker build copies into the runtime image. `GET /api/health` returns the API status.

Run `uv run --locked python -m pytest` from `backend/` to test static serving with a temporary export directory and exercise the health endpoint. Keep `pyproject.toml` and `uv.lock` in sync.

`app/auth.py` handles demo login, session checks and logout. The app factory generates a signing key at process startup, so a backend restart requires a fresh sign-in.
