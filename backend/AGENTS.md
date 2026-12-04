# Backend

`app/main.py` defines the FastAPI app factory. Register API routes before the root static mount. The factory serves the Next.js export from `frontend/out`, which the Docker build copies into the runtime image. `GET /api/health` returns the API status.

Run `uv run --locked python -m pytest` from `backend/`. Tests use temporary static and SQLite paths. Keep `pyproject.toml` and `uv.lock` in sync.

`app/auth.py` handles `POST /api/auth/login`, `GET /api/auth/session`, and `POST /api/auth/logout`. The signed session cookie is HTTP-only and uses `SameSite=Lax`. The app factory generates a signing key at process startup, so a backend restart requires a fresh sign-in.

`app/database.py` creates the SQLite schema during FastAPI startup, seeds the demo board once, and performs conditional writes. `app/board.py` resolves the owner from the signed session, validates snapshots, and handles authenticated `GET` and `PUT` at `/api/board`. Both return `{board, revision}`. A stale revision returns HTTP 409, and an invalid board payload returns HTTP 422.

Compose sets `DATABASE_PATH` to `/data/kanban.sqlite3` in the `kanban-data` volume. Outside Docker the default is `backend/db.sqlite3`. SQLite startup and frontend tests share the sample board in `frontend/src/lib/sample-board.json`. See [the database design](../docs/database.md) for the schema and ownership rules.

`app/openrouter.py` sends chat completions with a 30-second timeout. Set `OPENROUTER_API_KEY` and optionally `OPENROUTER_MODEL` in the root `.env` for Compose. The model defaults to `openrouter/free`. Requests with a JSON Schema require a provider that supports it. Backend tests mock OpenRouter.
