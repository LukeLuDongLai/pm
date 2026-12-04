# Kanban Studio

## Run locally

Open a terminal in `frontend/` with Docker running.

```bash
../scripts/start.sh
```

Open [Kanban Studio](http://127.0.0.1:8000/) and sign in with `user` and `password`. Use `../scripts/stop.sh` to stop the app. SQLite data persists in the Docker volume.

## Tests

Use Node 24 or 26 for the frontend tests.

```bash
npm ci
npm run test:unit
npx playwright install chromium
npm run test:e2e
```

Keep the Docker app running for Playwright. [Development and persistence tests](AGENTS.md#development-and-tests)
