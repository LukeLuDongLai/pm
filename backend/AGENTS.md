# Backend

FastAPI app run by Uvicorn, with dependencies managed by uv. The [architecture overview](../docs/architecture/overview.md) holds the HTTP contract (endpoints, request and response shapes, status codes). The [data model](../docs/architecture/data-model.md) holds the schema and the board validation rules.

## Code map

- `app/main.py`: the `create_app` factory. It initializes SQLite on startup, adds the session middleware and serves the Next.js export from `frontend/out`, which the Docker build copies into the runtime image.
- `app/auth.py`: demo login, session and logout routes, plus the `require_username` dependency.
- `app/board.py`: board Pydantic models and validation, owner resolution from the session, and `GET`/`PUT /api/board`.
- `app/database.py`: schema creation, the one-time demo seed, connection scope and the conditional update.
- `app/openrouter.py`: the OpenRouter client (30-second timeout).
- `app/chat.py`: `POST /api/chat`, the system prompt, the reply schema, and how card operations are applied.

## Rules

- Register API routes before the root static mount.
- Resolve the board owner from the signed session, never from the request body.
- Keep the board models in step with `BoardData` in `frontend/src/lib/kanban.ts`.
- Keep `pyproject.toml` and `uv.lock` in sync.
- The session signing key is generated at process startup, so a backend restart requires a fresh sign-in.

## Configuration

- `DATABASE_PATH`: Compose sets `/data/kanban.sqlite3` in the `kanban-data` volume. Outside Docker the default is `backend/db.sqlite3`.
- `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`: read at runtime. Compose loads them from the root `.env`. The model defaults to `openrouter/free`. Requests with a JSON Schema require a provider that supports it.
- SQLite startup seeds from `frontend/src/lib/sample-board.json`.

## Lint and tests

Run from `backend/` with Python 3.12+ and uv. Ruff is configured in `pyproject.toml` (line length 110).

```bash
uv run --locked ruff check .
uv run --locked ruff format --check .   # drop --check to apply formatting
uv run --locked python -m pytest
uv run --locked python -m pytest tests/test_board.py::test_name   # single test
```

Tests use temporary static and SQLite paths and mock OpenRouter.
