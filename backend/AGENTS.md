# Backend

`app/main.py` defines the FastAPI app factory. Register API routes before the root static mount. The factory serves the Next.js export from `frontend/out`, which the Docker build copies into the runtime image. `GET /api/health` returns the API status.

Run `uv run --locked python -m pytest` from `backend/`. Tests use temporary static and SQLite paths. Keep `pyproject.toml` and `uv.lock` in sync.

`app/auth.py` handles demo login, session checks and logout. The app factory generates a signing key at process startup, so a backend restart requires a fresh sign-in.

`app/database.py` creates the SQLite schema, seeds the demo board and performs conditional writes. `app/board.py` validates board snapshots and handles authenticated `GET` and `PUT` at `/api/board`. A stale revision returns HTTP 409.

Compose sets `DATABASE_PATH` to `/data/kanban.sqlite3` in the `kanban-data` volume. Outside Docker the default is `backend/db.sqlite3`. The app and frontend tests share the sample board in `frontend/src/lib/sample-board.json`. See [the database design](../docs/database.md) for the schema and ownership rules.
