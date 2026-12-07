# Kanban Studio

A local Kanban board with editable columns, drag-and-drop cards, and an AI chat that answers board questions and creates, edits, or moves cards.

## Run locally

With Docker running, start the app from the repository root.

```bash
./scripts/start.sh
```

Open [Kanban Studio](http://127.0.0.1:8000/) and sign in with `user` / `password`. For AI chat, set `OPENROUTER_API_KEY` in the root `.env`. The model defaults to `openrouter/free` and can be overridden with `OPENROUTER_MODEL`.

Run `./scripts/stop.sh` to stop the app. Board changes persist in the Docker volume.

## Tests

Use Node 24 or 26 for frontend tests (`nvm use` reads `.nvmrc`) and Python 3.12+ with uv for backend tests. Keep the app running for Playwright. CI runs the first two lines on every push and pull request.

```bash
(cd backend && uv run --locked ruff check . && uv run --locked ruff format --check . && uv run --locked python -m pytest)
(cd frontend && npm ci && npm run lint && npm run typecheck && npm run test:unit)
(cd frontend && npx playwright install chromium && npm run test:e2e)
```

The live persistence and AI chat Playwright cases are opt-in. See [frontend/AGENTS.md](frontend/AGENTS.md#development-and-tests).

## Documentation

[Specifications](docs/specs/README.md) · [Architecture](docs/architecture/overview.md) · [UI design](docs/design/ui.md) · [Plans](docs/plans/README.md) · [Technical tutorial](docs/guides/tutorial.md)

Contributors and coding agents start with [AGENTS.md](AGENTS.md).
