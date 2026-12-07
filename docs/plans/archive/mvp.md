# Project Management MVP plan

- Status: Complete (archived)
- Spec: [MVP specification](../../specs/mvp.md)
- Completed: 2026-12-04

> Historical record. The text below is kept as written during the MVP; only links were updated after the documentation moved. File paths named in the text (for example `docs/database.md`, `docs/architecture.md` or `docs/tutorial.md`) reflect the repository at the time and may differ from the current structure. Current requirements are in [the specifications](../../specs/README.md) and the current design is in [the architecture overview](../../architecture/overview.md).

Parts 1–10 are implemented and verified. The [architecture report](../../architecture/overview.md) and [technical tutorial](../../guides/tutorial.md) document the completed app.

The app runs locally in one Docker container. FastAPI serves the static Next.js app at `/` and the API under `/api`. One demo account signs in with `user` and `password`. Each account owns one board, and the SQLite schema will support additional users.

On first startup, the board starts with five columns in order (Backlog, Discovery, In Progress, Review, Done) and all eight sample cards. Users can rename columns, add, edit and remove cards, and drag cards within and between columns. Board changes persist in SQLite. The planned AI can create, edit and move one or more cards. Chat history will stay in the current page’s memory and clear on reload or sign-out.

Use the existing board components and color palette. Verify current stable versions and compatibility when introducing or updating dependencies, and keep the lockfiles in version control. Run Vitest and Testing Library for frontend unit and component tests, pytest and temporary SQLite databases for backend tests, and Playwright against the running app for browser tests. Record results as each part is verified. Use mocked OpenRouter responses in repeatable tests and run the live smoke checks separately.

## Part 1 — Plan

- [x] Review the root, backend and scripts instructions, frontend source and test configuration, and documentation guidelines.
- [x] Expand Parts 1–10 with implementation steps, checks and success criteria. Record the approved sample-card and chat-history decisions.
- [x] Create [frontend/AGENTS.md](../../../frontend/AGENTS.md) to describe the existing demo, its entry points and test commands.
- [x] Check the plan against the root requirements and verify the frontend guide against the repository. Confirm that the diff contains only planning and agent documentation.
- [x] Get user approval of this plan before starting Part 2.

**Success criteria**

The plan and frontend guide describe the agreed MVP and the existing demo accurately. The user approves the plan.

## Part 2 — Scaffolding

- [x] Create the FastAPI project in `backend/` with `uv` and a lockfile. Serve a static hello page at `/` that calls `GET /api/health` and displays the response.
- [x] Build a single runtime container and publish its port on localhost. Exclude local environment files and generated artifacts from the Docker build context.
- [x] Add `scripts/start.sh` and `scripts/stop.sh` for macOS and Linux. Resolve paths from the script location, use a consistent container name, and have stop preserve app data once SQLite is introduced.
- [x] Add a FastAPI smoke test for the HTML and health JSON. On macOS, build and start with the script, verify the page and API in the running container, stop it, and confirm the port is released. Check both scripts with `bash -n`.
- [x] Get user acceptance of Part 2. The user waived the Linux lifecycle check.

**Success criteria**

The Docker app displays the hello page and its API result. The start and stop scripts pass the macOS lifecycle check.

Verification on macOS ARM64 passed both pytest smoke tests and both Bash syntax checks. The scripts ran from outside the repository. Headless Chrome displayed `API status: ok` from the running container, and the stop script removed the container and released port 8000.

## Part 3 — Serve the frontend

- [x] Enable Next.js static export and build it in a Docker build stage using the npm lockfile. Use a Node version supported by the frontend build and test dependencies. Include the exported site in the FastAPI runtime image.
- [x] Replace the hello page with the exported board. Verify that FastAPI serves the index, JavaScript, CSS, fonts and other assets while API routes remain reachable. Account for the existing Google font downloads during the build.
- [x] Run frontend lint and the Vitest suite. Cover five columns and all eight sample cards, renaming, adding and removing cards, same-column and cross-column moves, and drops on empty columns.
- [x] Point Playwright at the FastAPI-served export and verify initial render, interactive controls and pointer drag-and-drop. Check the browser for failed asset requests.

**Success criteria**

The existing interactive demo runs at `/` from the single container and `/api/health` still returns JSON.

On macOS, lint passed, all 7 Vitest tests and both pytest smoke tests passed, and all 6 Playwright cases passed twice against Docker and once against the Next.js dev server. The live `/api/health` returned `{"status":"ok"}`. Playwright verified that the runtime served JavaScript, CSS, fonts and the favicon and that cards retained their drag instructions after hydration.

The Docker build used Node 26 and Next.js 16.5.0. Updating the frontend lockfile resolved the advisories reported by the initial build. npm reported zero vulnerabilities in the refreshed lockfile. ESLint 9 remains for compatibility with the plugins in Next.js’s lint preset.

The drag context uses a stable React ID to keep cards linked to their accessibility instructions across hydration. After the user reported difficulty dropping into empty columns, the board switched from corner-distance targeting to checking which drop zone contains the pointer. The corner-distance calculation could favor a nearby card even when the pointer was inside the target column. Chromium regression tests cover drops near the left edges of empty Discovery and Review columns.

## Part 4 — Demo sign-in

- [x] Add login, current-session and logout endpoints under `/api/auth`. Validate the demo credentials in FastAPI and use an HTTP-only, signed session cookie with SameSite protection for local use.
- [x] Check the session before mounting the board. Show a sign-in form to signed-out users, an error for invalid credentials, and a sign-out control for signed-in users.
- [x] Test valid and invalid login, missing or invalid session cookies, and logout in FastAPI. Use Playwright to verify the signed-out landing page, successful sign-in, session continuity on reload, and return to sign-in after logout.

**Success criteria**

A fresh visit to `/` shows sign-in. The demo credentials unlock the board, and signing out clears the session and hides the board.

On macOS, lint, all 7 Vitest tests, all 5 pytest tests, and all 9 Playwright cases against Docker passed. The cookie uses a signing key generated at backend startup, so a browser reload preserves the session and a backend restart requires a fresh sign-in.

## Part 5 — SQLite design

- [x] Write the schema proposal in [docs/database.md](../../architecture/data-model.md). Start with a users table and a board row uniquely owned by a user, containing the board JSON and a revision for conditional writes.
- [x] Describe how the JSON maps to the demo’s ordered columns and card references. Specify the five fixed column IDs and their order, card identity and membership rules, and validation before writes.
- [x] Document how the SQLite file and schema are initialized, how the demo account receives the eight-card seed once, and where the Docker volume stores the file.
- [x] Check the proposal against the existing frontend types and the login flow. Walk through first startup, restart with existing data, a second user’s isolated board, and competing updates.
- [x] Get user approval of the database proposal before starting Part 6.

**Success criteria**

The approved proposal explains ownership, startup, seeding, validation and how concurrent writes avoid lost edits.

## Part 6 — Board API and persistence

- [x] Implement the approved schema and automatic initialization. Mount a Docker volume for the SQLite file and seed the demo account with the existing board. Keep one canonical sample board fixture for the app and relevant tests.
- [x] Implement authenticated `GET /api/board` and `PUT /api/board`. Resolve ownership from the session, return the stored board and revision, validate JSON and fixed-column constraints, and reject a stale revision with HTTP 409. Save the board and new revision in one transaction.
- [x] Test initialization of a missing database, repeat startup, the exact sample seed, user isolation, unauthenticated access, valid saves, invalid card references and columns, and conflicting writes. Verify that a failed write preserves the saved board.
- [x] Update `backend/AGENTS.md` once the backend layout and test commands are established.

**Success criteria**

The API reads and updates the signed-in user’s board. Data survives stop and restart, and stale or invalid updates leave saved data intact.

On macOS, all 23 pytest tests, all 7 Vitest tests, lint, and all 9 Docker Playwright cases passed. A disposable Compose volume verified the eight-card seed at revision 1, a saved move at revision 2, HTTP 409 for a stale save, and persistence after taking the container down and starting it again.

## Part 7 — Connect the board to the API

- [x] Load the board from the API after sign-in. Add loading and save-error states, and use the returned board and revision after writes.
- [x] Persist column renames, card creation, removal, movement and reordering through the board API. Add a way to edit a card’s title and details. Submit text edits when the user commits them and prevent overlapping manual saves from overwriting one another.
- [x] Handle an expired session by returning to sign-in. On a conflict, reload the saved board and tell the user that their change could not be saved.
- [x] Add component tests for editing, loading and failed saves. In Playwright, rename a column, create and edit a card, reorder and move cards, and remove a card. Verify persistence after reload and after signing out and back in. Verify persistence across a Docker stop and start.

**Success criteria**

Each board action is reflected in the UI and SQLite. A failed or conflicting save is visible to the user and leaves the saved board intact.

Each committed manual edit sends one complete board and its current revision. Renames commit on Enter or blur, card forms commit on submit, and moving or reordering a card commits on drop. Cancelled or unchanged drops send no write. The browser allows one manual save at a time and uses the returned snapshot so it displays confirmed changes. On a conflict, it fetches the latest revision and leaves the user to decide whether to reapply their change.

The regular browser interaction tests substitute their own board API responses. The opt-in live tests use a fresh, disposable Compose volume so their writes are isolated from the user's saved board. See [the frontend test instructions](../../../frontend/AGENTS.md#development-and-tests).

On macOS, lint, TypeScript, all 13 Vitest tests, all 23 pytest tests, and all 12 Chromium cases passed. The live browser cases used a disposable Docker volume to verify persistence through reload and sign-out, plus recovery from a revision conflict. After a Docker stop and start, the API returned the browser’s saved column rename, card move, and removal at revision 8.

## Part 8 — OpenRouter connectivity

- [x] Pass `OPENROUTER_API_KEY` from the root `.env` into the backend’s runtime environment. Keep the key out of the image, frontend and logs. Default to `openrouter/free` and allow configuration with `OPENROUTER_MODEL`.
- [x] Implement a small OpenRouter client with a request timeout and clear handling for missing configuration, transport and provider errors. Require provider support when sending a JSON Schema.
- [x] Cover request construction and failures with a mocked provider. Run a live smoke check from the container using `2+2` and verify the answer is `4`. Verify separately that the free router accepts a simple JSON Schema and returns valid structured data.

**Success criteria**

The running backend can reach OpenRouter with the existing key, and the selected model passes both live smoke checks.

All 34 pytest tests passed on macOS. In an isolated Docker Compose project, `openrouter/free` routed the plain `2+2` request to `liquid/lfm-3-1.7b:free`, which returned `4`. It routed the strict JSON Schema request to `nvidia/nemotron-3.5-super-vl:free`, which returned `{"answer": 4}` with the required integer field.

## Part 9 — Board-aware AI backend

- [x] Add authenticated `POST /api/chat`. Load the current board JSON and revision from SQLite and send the board, the user’s message and the page’s conversation history to OpenRouter.
- [x] Define a Structured Outputs schema with a reply and an optional list of card create, edit and move operations. Validate each operation against the board, generate new card IDs on the server, and apply a valid batch atomically using the board revision from before the model call.
- [x] Return the reply and the saved board and revision when the AI makes changes. Return a clear error if provider output is invalid or if the board changed during the request. Leave the saved board intact on failure.
- [x] Test that the request includes the current persisted board, the new message and prior turns in order. Cover a reply without changes, a batch exercising create, edit and move, invalid targets, a partially invalid batch, a concurrent manual edit, and provider or parsing failures.

**Success criteria**

An authenticated chat request can answer a board question or perform one or more valid card changes. The response reflects the committed result, and failed batches leave the board intact.

All 52 pytest tests passed on macOS. Docker smoke tests with a loopback mock and with live `openrouter/free` both verified a board answer that preserved revision 1 and a create, edit, and move batch persisted together at revision 2. The live test used a fresh database seeded with the built-in sample board and sent a follow-up with the previous test turns. Chat reads the board before calling OpenRouter and uses that revision to check for conflicting changes when the call returns.

## Part 10 — AI chat sidebar

- [x] Add a responsive chat sidebar with the existing palette, readable messages, a composer, and pending and error states. Keep conversation turns in page memory, including when the sidebar is collapsed, and clear them on reload or sign-out.
- [x] Send each message with prior turns to the chat API. When the API returns a saved board, refresh the visible board automatically using its revision. Discard stale responses so late requests cannot restore older board data or the UI after logout.
- [x] Add component and Playwright coverage for sending messages, replies, follow-ups, loading and error states, refresh behavior and history reset. Verify the layout at desktop and mobile widths and that drag-and-drop remains usable.
- [x] Run the backend and frontend suites against isolated data. Run a live browser smoke test in Docker with a board question and a request that creates, edits and moves cards. Verify that the board refreshes and that the changes survive reload. Recheck the macOS scripts and document the run, stop and test commands in a minimal README.

**Success criteria**

The user can chat about the board and have the AI create, edit or move cards. Confirmed changes appear without a page reload and remain after one, while chat starts fresh.

On macOS, lint, TypeScript, 19 Vitest tests, 52 pytest tests, and 14 Chromium cases passed. The browser cases covered the sidebar at 1440 and 390 pixels, pointer dragging with it open, and saving to an isolated SQLite volume. The separate live Chromium case passed against `openrouter/free`. The board question left revision 1 intact, and the card batch was visible at revision 2 before and after reload. One live rerun returned invalid model output. The browser displayed the error, SQLite kept all eight seed cards at revision 1, and a fresh conversation passed on retry. Both Bash syntax checks and the macOS start and stop lifecycle checks passed from outside the repository. [Run and test commands](../../../README.md)

## After implementation and testing

- [x] Review the final codebase, configuration, tests and this plan.
- [x] Write `docs/architecture.md` using [the architecture guidelines](../../guidelines/architecture-guidelines.md). Review it before writing `docs/tutorial.md` using [the tutorial guidelines](../../guidelines/tutorial-guidelines.md).
- [x] Verify both documents against the implementation. Check paths, commands, diagrams and examples, and use cross-references where they cover related material. Keep this phase scoped to documentation.

**Success criteria**

Both documents match the tested app. The architecture explains the system design and the tutorial walks through the actual implementation.
