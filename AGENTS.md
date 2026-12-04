# The Project Management MVP web app

## Business Requirements

This project is building a Project Management App. Key features:

- A user can sign in
- When signed in, the user sees a Kanban board representing their project
- The Kanban board has fixed columns that can be renamed
- The cards on the Kanban board can be moved with drag and drop, and edited
- There is an AI chat feature in a sidebar; the AI is able to create / edit / move one or more cards

## Limitations

For the MVP, there will only be a user sign in (hardcoded to 'user' and 'password') but the database will support multiple users for future.

For the MVP, there will only be 1 Kanban board per signed in user.

For the MVP, this will run locally (in a docker container)

## Current implementation

Parts 1–10 are complete. One Docker container runs FastAPI, serves the static Next.js export at `/`, and exposes the API under `/api`. The build uses the npm lockfile for the frontend and `uv` for Python.

- FastAPI authenticates the demo account with a signed, HTTP-only session cookie. Reloading preserves the session. A backend restart requires a fresh sign-in.
- SQLite starts with the five fixed columns and eight sample cards. The named Docker volume stores `/data/kanban.sqlite3`, and the board API uses revision checks to prevent lost writes. See [the database design](docs/database.md).
- The browser loads the signed-in user's board from the API and saves changes as they are committed.
- [The server scripts](scripts/AGENTS.md) support macOS and Linux and were verified on macOS. The user waived the Linux lifecycle check.

The OpenRouter client reads `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` from the backend runtime environment. Compose loads these values from the root `.env`. The chat sidebar uses the authenticated chat API to answer questions and apply batches of card creates, edits, and moves. Confirmed changes update the board by revision. Chat history stays in the page's memory and clears on reload or sign-out. See the [architecture report](docs/architecture.md) and [technical tutorial](docs/tutorial.md).

## Color Scheme

- Accent Yellow: `#ecad0a` - accent lines, highlights
- Blue Primary: `#209dd7` - links, key sections
- Purple Secondary: `#753991` - submit buttons, important actions
- Dark Navy: `#032147` - main headings
- Gray Text: `#888888` - supporting text, labels

## Coding standards

1. Use latest versions of libraries and idiomatic approaches as of today
2. Keep it simple - NEVER over-engineer, ALWAYS simplify, NO unnecessary defensive programming. No extra features - focus on simplicity.
3. Be concise. Keep README minimal. IMPORTANT: no emojis ever
4. When hitting issues, always identify root cause before trying a fix. Do not guess. Prove with evidence, then fix the root cause.

## Working documentation

Review [the implementation plan](docs/PLAN.md) before proceeding. Directory guides cover the [backend](backend/AGENTS.md), [frontend](frontend/AGENTS.md), and [server scripts](scripts/AGENTS.md).

## Post-Implementation Learning Documentation

After implementation and testing are complete:

1. Review the actual codebase and PLAN.md.
2. Follow docs/guidelines/architecture-guidelines.md to generate docs/architecture.md.
3. Follow docs/guidelines/tutorial-guidelines.md to generate docs/tutorial.md.
4. Verify both reports against the actual codebase and avoid unnecessary duplication.
5. Do not modify application code while generating documentation.
