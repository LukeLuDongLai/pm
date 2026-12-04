# Kanban Studio

## Run locally

With Docker running, open a terminal in `frontend/`. For AI chat, add `OPENROUTER_API_KEY` to the root `.env`. The model defaults to `openrouter/free` and can be set with `OPENROUTER_MODEL`.

```bash
../scripts/start.sh
```

Open [Kanban Studio](http://127.0.0.1:8000/) and sign in with `user` and `password`. Open **AI chat** to ask about the saved board or request card changes. Chat clears on reload or sign-out. Use `../scripts/stop.sh` to stop the app. The Docker volume preserves board changes.

## Tests

Use Node 24 or 26 for the frontend tests.

```bash
npm ci
npm run lint
npm run test:unit
npx playwright install chromium
npm run test:e2e
(cd ../backend && uv run --locked python -m pytest)
```

Keep the Docker app running for Playwright. [Development and persistence tests](AGENTS.md#development-and-tests)
