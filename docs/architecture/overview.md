# Kanban Studio architecture

Kanban Studio is a local project-management app for one demo user and one board. The board has five fixed columns with editable names. People can add, edit, remove, and drag cards. They can also ask the AI about the saved board or request card creation, editing, and movement. SQLite preserves board changes between runs. The browser keeps the conversation until reload or sign-out. The [MVP specification](../specs/mvp.md) states the requirements, the [archived MVP plan](../plans/archive/mvp.md) records the scope and verification of each part, and the [design guide](../design/ui.md) covers visual and interaction conventions. The [technical tutorial](../guides/tutorial.md) walks through the code.

## Runtime and technology choices

```mermaid
flowchart LR
    Browser[Browser]
    Router[OpenRouter]
    subgraph Local[Local Docker Compose project]
        subgraph App[App container]
            Server[Uvicorn and FastAPI]
            Assets[Next.js static export]
        end
        Volume[(SQLite database on named volume)]
        Server --> Assets
        Server --> Volume
    end
    Browser <-->|Same-origin HTTP| Server
    Server <-->|HTTPS chat completions| Router
```

| Technology | Role and fit |
| --- | --- |
| Next.js App Router, React, TypeScript | Next builds the page and assets ahead of time. React handles the interactive board and session state in the browser. TypeScript describes the shared shapes within the frontend and catches mismatches at build time. |
| Tailwind CSS, dnd-kit | Tailwind utilities and palette variables style the board and chat. dnd-kit handles pointer and keyboard dragging and drop targets. An app-specific function decides how a drop actually changes card order. |
| Python, FastAPI, Pydantic, Uvicorn | Uvicorn runs the ASGI app. FastAPI registers HTTP handlers and injects the authenticated username. Pydantic validates typed bodies and generates the AI response schema. For a Spring Boot reader, route functions and dependencies play roles similar to controller methods and injected collaborators. |
| SQLite | The app needs one durable board per user and a conditional update. A local file supports both without a separate database service. Python's standard `sqlite3` module handles transactions and queries. |
| OpenRouter | The backend sends chat completions over HTTPS with Python's standard library. The service routes model requests and returns structured output when requested. The application owns the interpretation and persistence of that output. |
| Docker Compose, npm, uv | Compose starts the app and attaches storage. npm and uv install the frontend and backend from their respective lockfiles. Build tooling and the runtime are separated by the Dockerfile's stages. |
| pytest, Vitest, Testing Library, Playwright, ESLint, Ruff, GitHub Actions | The test tools cover the API and SQLite, React interaction, and the actual browser respectively. ESLint and the TypeScript check cover the frontend source, and Ruff lints and formats the backend. A GitHub Actions workflow runs the linters, pytest and Vitest on every push and pull request. |

The single-container and single-board choices come from the MVP requirements. A practical benefit is that the static app and API share an origin, so the browser uses relative `/api` URLs and its session cookie. A separate Next.js server would be useful if the frontend needed server rendering on each request. The current page builds statically and gets user-specific data after hydration. [MVP specification](../specs/mvp.md) · [Dockerfile](../../Dockerfile) · [Frontend dependencies](../../frontend/package.json) · [Backend dependencies](../../backend/pyproject.toml)

## Repository map

```text
.
├── Dockerfile and compose.yaml          Build and runtime configuration
├── backend/
│   ├── app/
│   │   ├── main.py                     App factory, startup, and static mount
│   │   ├── auth.py                     Login, cookie session, and authorization dependency
│   │   ├── board.py                    Board types, validation, and board HTTP routes
│   │   ├── database.py                 Schema, seed, connection scope, and conditional update
│   │   ├── chat.py                     Chat route, prompt, schema, and card operations
│   │   └── openrouter.py               Outbound HTTPS client
│   ├── tests/                          Backend tests and temporary database fixture
│   └── pyproject.toml and uv.lock      Python dependencies
├── frontend/
│   ├── src/app/                        Page, layout, fonts, and global styles
│   ├── src/components/                 Session, board, cards, and chat sidebar
│   ├── src/lib/                        API clients, board logic, and sample board JSON
│   ├── tests/                          Chromium browser scenarios
│   └── package.json and package-lock.json
├── scripts/                            Compose start and stop wrappers
└── docs/                               Specs, architecture, design, plans, and guides
```

`app.main:create_app` is the backend entry point. Its lifecycle hook initializes SQLite. `frontend/src/app/page.tsx` is the frontend entry point and renders `BoardSession`. The build emits generated assets into `frontend/out`, and the Docker volume holds the runtime database. The ignored root `.env` supplies local service settings. [Backend entry point](../../backend/app/main.py) · [Frontend entry point](../../frontend/src/app/page.tsx)

## Data architecture

```mermaid
erDiagram
    USERS ||--o| BOARDS : owns
    USERS {
        INTEGER id PK
        TEXT username UK
    }
    BOARDS {
        INTEGER user_id PK, FK
        TEXT board_json
        INTEGER revision
    }
```

`boards.user_id` is both the foreign key and primary key, allowing one board per user. `board_json` holds an ordered array of columns and a map of card IDs to cards. Each column's `cardIds` array determines the order within that column. The relational tables govern ownership. The stored document keeps the board aggregate in the same shape that the browser uses.

On startup, `initialize_database` creates missing tables, inserts the demo user if needed, and seeds that user's board once from the same sample JSON used by frontend tests. The schema requires valid JSON and a positive revision. `Board` checks the five fixed column IDs in order, consistent card IDs, nonblank card titles, and exactly one column membership per card. `connect_database` enables foreign keys for each connection. [Database design and SQL](data-model.md)

SQLite updates the document and increments its revision in one statement, scoped by owner and expected revision. This is optimistic concurrency control. Two writers can both read revision 1. The first valid write advances it to 2, and the second receives `409`. A single document keeps reads and writes simple for one small board. Larger boards or card-level queries would make row-based storage and more granular updates worth evaluating. [Database implementation](../../backend/app/database.py)

## HTTP and authorization

| Endpoint | Request and result | Main failures |
| --- | --- | --- |
| `GET /api/health` | Returns `200` with `{"status":"ok"}` | A successful result checks app reachability. |
| `POST /api/auth/login` | `{username, password}` returns `200` with `{username}` and sets the session cookie. | `401` for invalid credentials, `422` for malformed input |
| `GET /api/auth/session` | Returns `200` with `{username}` for a signed-in session. | `401` without a valid session |
| `POST /api/auth/logout` | Clears the session and returns `204`. | |
| `GET /api/board` | Returns `200` with `{board, revision}` for the signed-in user. | `401` without a usable session, `404` if the board is missing |
| `PUT /api/board` | Accepts `{board, revision}` and returns the saved snapshot at its new revision. | `401`, `404`, `409` for a stale revision, `422` for an invalid payload |
| `POST /api/chat` | Accepts `{message, history?}`, where `history` is an ordered list of `{role, content}` turns with `user` or `assistant` roles. Returns `{reply}` for a read-only result or `{reply, board, revision}` after a write. | `401`, `404`, `409` if the board changed, `422` for invalid input, `502` for provider or model-output failures |

`SessionMiddleware` signs the HTTP-only session cookie and uses `SameSite=Lax`. The app creates the signing key at process startup. A page reload can retain the cookie, while restarting the backend requires sign-in again. `require_username` reads the session and `resolve_user_id` looks up the corresponding database ID. Board and chat handlers use that ID, keeping authorization independent of the body supplied by a browser or model. [Authentication routes](../../backend/app/auth.py) · [Board routes](../../backend/app/board.py) · [Chat route](../../backend/app/chat.py)

## Browser state and manual editing

Next.js emits HTML, JavaScript, CSS, and self-hosted font files at build time. FastAPI registers `/api` routes before mounting the frontend at `/`. On hydration, `BoardSession` checks the session and mounts `KanbanBoard` after sign-in. `KanbanBoard` owns the current snapshot and accepts newer revisions whether they come from a manual save, a conflict refresh, or chat. `KanbanColumn`, `KanbanCard`, and `CardForm` render the individual controls. `kanban.ts` computes card order for pointer and keyboard drops.

Manual writes are serialized within the board UI. Renaming commits on Enter or blur, forms commit on submit, and a drop commits when it changes the card order. When a write conflicts, the app tries to load the latest board. If that refresh fails, the last snapshot remains visible with editing disabled until the board can be reloaded. The sidebar retains its state throughout this recovery. [Frontend guide](../../frontend/AGENTS.md) · [Board component](../../frontend/src/components/KanbanBoard.tsx)

## AI request and write flow

```mermaid
sequenceDiagram
    actor User
    participant UI as ChatSidebar and KanbanBoard
    participant API as FastAPI chat route
    participant DB as SQLite
    participant OR as OpenRouter
    User->>UI: Sends a question or card request
    UI->>API: POST /api/chat with message and history
    API->>DB: Load signed-in user's board and revision
    DB-->>API: Board snapshot
    API->>OR: System prompt, prior turns, and current board with message
    OR-->>API: Reply and nullable list of operations
    API->>API: Parse and validate the model response
    alt Valid operations change the board
        API->>DB: Conditional update using original revision
        DB-->>API: New revision or conflict
        API-->>UI: Reply with new board, or HTTP 409
    else Valid answer with no board change
        API->>DB: Check original revision still matches
        API-->>UI: Reply, or HTTP 409
    else Provider failure or invalid model response
        API-->>UI: HTTP 502
    end
```

The sidebar submits previous successful turns in order and the latest message. The backend builds its own system prompt and puts the current SQLite board and new message into the latest user turn. It requests a strict JSON Schema and requires provider support. The default `openrouter/free` can route successive requests to different free models. The HTTP client uses a 30-second timeout for network operations and reports generic messages or HTTP status codes when the provider fails. Each call sends board context and conversation to an external service. [OpenRouter Free Models Router](https://openrouter.ai/docs/guides/routing/routers/free-router) · [HTTP client](../../backend/app/openrouter.py)

The route closes the initial SQLite connection before waiting for the model. It validates the returned structure, applies allowed operations in order to a copy, and validates the whole board again. Creates receive server-generated IDs, edits preserve fields supplied as `null`, and cross-column moves append to the destination. An unknown reference, malformed reply, or stale revision prevents the batch from being saved. A successful answer with no effective board change leaves the revision unchanged. [Chat models and operation application](../../backend/app/chat.py)

The sidebar starts collapsed. On wide screens it sits beside the board, and on smaller screens it appears above it. Closing it leaves the component mounted, including its draft and conversation. Reloading or signing out clears that state. Unmounting aborts the browser's pending request and discards late UI updates. The backend can finish and save an accepted request after the browser aborts it. [Chat sidebar](../../frontend/src/components/ChatSidebar.tsx)

## Deployment, testing, and limits

The Dockerfile builds the export using Node 26 and `npm ci`, then copies `out` into a Python runtime image that installs the backend from `uv.lock`. Compose publishes the app at `127.0.0.1:8000`, attaches `kanban-data` at `/data`, and supplies the OpenRouter variables to the backend at runtime. Start and stop scripts locate the Compose file relative to the script. `docker compose down` removes the container and network while preserving the named volume. [Local commands](../../README.md#run-locally) · [Compose configuration](../../compose.yaml)

pytest uses temporary SQLite databases and mocks OpenRouter for deterministic coverage of ownership, validation, atomic writes, and concurrent edits. Vitest and Testing Library exercise browser state without needing a server. Playwright runs the built app in Chromium. Ordinary board and chat tests substitute API responses where they make changes. The persistence and live chat cases opt in against disposable databases. Part 10 verified desktop and mobile layouts, a drag with the sidebar open, and the persistence of a live AI batch after reload. A separate live response failed validation and left all eight seed cards and revision 1 intact. [Test results](../plans/archive/mvp.md#part-10--ai-chat-sidebar)

The hardcoded demo credentials, loopback HTTP, and startup-generated signing key suit local use. A hosted deployment would first need real identity, HTTPS with secure cookies, a stable signing secret, and an explicit policy for sending board data to a provider. The static export could still be served by FastAPI behind a TLS proxy. Separate asset hosting would require a decision about session origin and routing. A larger installation would also need database migrations, durable backups, and monitoring of provider failures and latency. Moving beyond one board per user would require changing the board key and adding board-level authorization. The current layout and pointer interactions were tested in Chromium, with the mobile case using a resized browser viewport. [Requirements](../specs/mvp.md) · [Browser tests](../../frontend/tests)

## Architecture decisions

The [decision records](decisions/README.md) explain significant choices: [one container](decisions/0001-single-container-static-export.md), [the board document and revision](decisions/0002-board-json-document-with-revision.md), [validated AI batches](decisions/0003-ai-structured-outputs-server-validated-batches.md), [chat history in page memory](decisions/0004-chat-history-in-page-memory.md) and [the session cookie](decisions/0005-signed-cookie-session-startup-key.md). The [data model](data-model.md) gives the schema and validation rules.
