# Learn Kanban Studio through its code

Start with basic HTTP, JSON, SQL, and object-oriented programming. Java or Spring Boot experience helps with the API examples. By the end you should be able to trace a sign-in, follow a card move through React and SQLite, explain how an AI reply becomes a validated batch, and choose a test at the appropriate layer. Read the [architecture report](../architecture/overview.md) for the system boundaries and API reference. This walkthrough focuses on how the code implements them.

## 1. Run the app and find the entry points

From the repository root with Docker running, start the app and check its health endpoint.

```bash
./scripts/start.sh
curl --fail http://127.0.0.1:8000/api/health
```

Open `http://127.0.0.1:8000/` and use the demo account `user` with password `password`. For chat, place `OPENROUTER_API_KEY` in the root `.env`. `OPENROUTER_MODEL` can override the default `openrouter/free`. Run the start script again after changing runtime configuration. To stop the app, run `./scripts/stop.sh`. It preserves the named SQLite volume. If startup fails, use `docker compose ps` and `docker compose logs app` from the root to check whether the service is running and read the startup error. [Local commands](../../README.md#run-locally) · [Server scripts](../../scripts/AGENTS.md)

The `Dockerfile` has two jobs. The Node 26 stage runs `npm ci` to install the versions recorded in `package-lock.json`. `npm run build` runs Next.js and produces a static export because `next.config.ts` sets `output: "export"`. This stage downloads the configured Google fonts and includes their files in the result. The Python stage uses `uv sync --locked --no-dev --no-cache` to install from `uv.lock`, copies the export and the shared seed JSON, and starts Uvicorn. A Docker image supplies files and a startup command, a container runs that image, and a named volume keeps the database outside the container's writable layer. [Dockerfile](../../Dockerfile) · [Next configuration](../../frontend/next.config.ts)

Trace the startup command `uvicorn app.main:create_app --factory`. Uvicorn imports the module, calls the named Python function, and runs its ASGI app. `create_app` takes optional filesystem paths, which lets tests supply a temporary database and static directory. The lifespan context manager calls `initialize_database` before its `yield`. FastAPI registers the API routers before mounting static files, so `/api` routes are matched before the broader `/` mount. [App factory](../../backend/app/main.py) · [Backend test fixture](../../backend/tests/conftest.py)

## 2. Read a FastAPI route like a controller method

A Python decorator such as `@router.post("/login")` associates a function with an HTTP method and path. An `APIRouter` groups related functions under a prefix. FastAPI reads annotations when it binds parameters. A Pydantic `BaseModel` parameter represents JSON input to be parsed and validated before the handler uses it. You can compare the combination to a Spring `@PostMapping` method using a typed `@RequestBody`.

Trace `BoardSession.signIn` in the browser. It reads the HTML form with `FormData`, sends JSON to `/api/auth/login`, and sets `session` to `signed-in` on a successful response. In `auth.py`, `login` checks the two credentials and writes `request.session["username"]`. Starlette's middleware signs the session and adds the cookie to the response. A later same-origin request carries that cookie back to FastAPI. `BoardSession` also calls `/api/auth/session` on mount, which is why a reload can restore the board. [Sign-in component](../../frontend/src/components/BoardSession.tsx) · [Authentication routes](../../backend/app/auth.py)

Look for this parameter in both board handlers and `post_chat`.

```python
username: Annotated[str, Depends(require_username)]
```

`Annotated` attaches metadata to a type. Here `Depends` tells FastAPI to run `require_username` and supply its return value as the argument. Raising `HTTPException` there ends the request with `401`. The board handler then queries the database for the user's ID and uses it to scope the board query. The same dependency and lookup serve manual and AI requests. To see the distinction between session authentication and ownership, read `test_board_reads_and_writes_are_scoped_to_session_owner`. It seeds a second database user and overrides the dependency to simulate that user's session. [Board routes](../../backend/app/board.py) · [Ownership test](../../backend/tests/test_board.py)

## 3. Follow a card from React to SQLite

### Read the browser state

The App Router uses `src/app/page.tsx` for `/` and `layout.tsx` for the shared HTML shell. `page.tsx` renders `BoardSession`, a Client Component. Hydration connects the JavaScript event handlers and state to the page that was built ahead of time. TypeScript's `BoardSnapshot` type keeps the board and its revision together in the browser. JSX renders current state, props pass data and callbacks to child components, and `useState` schedules a render when state changes. A `useRef` holds work such as the active request controller or save flag between renders. Updating a ref itself does not schedule a render. [Page entry point](../../frontend/src/app/page.tsx) · [Snapshot type and fetch helper](../../frontend/src/lib/board-api.ts)

`KanbanBoard` loads the snapshot with a `useEffect`, then derives the rendered cards from `column.cardIds`. The column components receive callbacks for saves. This is React's lifted state pattern. The parent owns the snapshot, and children own details such as an open edit form. `CardForm` controls its inputs by assigning each input's `value` from React state and updating that state in `onChange`. The form stays open if its save callback reports failure, so an unsaved draft remains available. [Board component](../../frontend/src/components/KanbanBoard.tsx) · [Card form](../../frontend/src/components/CardForm.tsx)

Tailwind styles are composed from utility classes and shared palette variables in `globals.css`. Open the sidebar at a desktop and a mobile width and find the conditional `xl:` grid class in `KanbanBoard`. Then inspect the `@container` and `@min-[11.5rem]` classes in `KanbanCard`. The grid responds to the viewport, and the card's action layout responds to the space available inside the card. The chat transcript uses a labelled `log` region, and its toggle exposes `aria-expanded`. [Palette](../../frontend/src/app/globals.css) · [Responsive card](../../frontend/src/components/KanbanCard.tsx) · [Chat sidebar](../../frontend/src/components/ChatSidebar.tsx)

### Trace the drop and the write

For a pointer or keyboard drop, dnd-kit supplies the active card ID and the target ID. `handleDragEnd` calls `moveCard` from `kanban.ts`. The helper derives the source and destination columns and returns new column arrays for changes. This makes the movement logic easy to test with plain objects. If the returned array is the same reference, the board skips the write. Otherwise `saveBoard` sends the new board and its current revision to `PUT /api/board`. [Movement function and test](../../frontend/src/lib/kanban.ts) · [Unit cases](../../frontend/src/lib/kanban.test.ts)

The handler in `board.py` validates the incoming `BoardSnapshot`. Strict Pydantic models enforce types and reject unknown fields. The `Board` model's after-validator checks rules across fields, such as a card being placed in exactly one column. The route calls `save_board`, and `update_board` executes this SQL.

```sql
UPDATE boards
SET board_json = ?, revision = revision + 1
WHERE user_id = ? AND revision = ?
RETURNING board_json, revision
```

The placeholders receive the JSON document, user ID, and expected revision. Parameter binding keeps those values separate from the query text. The value in `RETURNING` tells the server which revision it saved. A second request with an obsolete revision matches zero rows and gets `409`. In the browser, that status triggers a fresh board read. The context manager in `connect_database` scopes each connection and transaction. Its `with` block commits on normal exit and rolls back on failure. [Conditional update and connection code](../../backend/app/database.py) · [Schema details](../architecture/data-model.md)

The snapshot boundary matters even after a request succeeds. Consider these two lines from `acceptSnapshot` in `KanbanBoard`.

```tsx
const acceptSnapshot = useCallback((incoming: BoardSnapshot) => {
  setSnapshot((current) => !current || incoming.revision > current.revision ? incoming : current);
}, []);
```

The functional updater receives the latest React state when React processes the update. If the board already displays revision 3 and a late chat response carries revision 2, the updater keeps revision 3. The server comparison protects durable writes. The browser comparison protects the ordering of displayed results. [Board component](../../frontend/src/components/KanbanBoard.tsx) · [Late response test](../../frontend/src/components/KanbanBoard.test.tsx)

## 4. Trace an AI-assisted change

1. `ChatSidebar.sendMessage` trims the draft and starts one request with an `AbortController`. `requestChat` sends `{message, history}` to `/api/chat`. The history contains the previous successfully paired user and assistant turns. The pending user message is visible while the request runs.
2. `post_chat` resolves the session owner, reads the saved board and its revision, and closes the database connection. It assembles the system prompt, the history, and a final user turn containing the latest board and message. The system prompt directs the model to treat the board as data and propose operations for requested card changes.
3. `chat_completion` sends an HTTPS POST with the key as a bearer header and the JSON Schema in `response_format`. It checks transport and provider errors before returning the completion content. The app turns the Pydantic result model into JSON Schema in one line.

   ```python
   REPLY_SCHEMA = {"name": "board_reply", "strict": True, "schema": ModelReply.model_json_schema()}
   ```

4. A language model generates the reply and proposals from its context. Structured Outputs supplies a machine-readable format that compatible endpoints can enforce. `ModelReply.model_validate_json` parses and validates the content again on the backend. A reply is required. `operations` can be `null`, an empty array, or an array of typed `create`, `edit`, and `move` operations. For an edit, `null` keeps a field and `""` can clear details.
5. `apply_operations` uses `board.model_copy(deep=True)` so it can apply changes to nested objects while keeping the original snapshot available. It looks up targets by ID and generates IDs for created cards. It validates the whole candidate board before `save_board` can run. If a valid batch changes the board, the backend commits it using the revision from before the model call. Invalid output results in `502`, and a competing write results in `409`.
6. On success, the sidebar adds both turns to history and gives the board component any saved snapshot. A `409` triggers a board refresh and keeps the failed draft available. A `502` can be retried from that draft. Closing the sidebar hides it while preserving its state. A reload starts a fresh conversation. Sign-out unmounts the board and chat, and unmounting aborts the pending browser request.

A representative successful read-only response is `{"reply":"QA micro-interactions is in Review."}`. A successful mutating response adds `board` and `revision` at the same level as `reply`. The browser can render the confirmed board without calling `PUT /api/board` for the AI change. The backend has already applied it. [Chat UI](../../frontend/src/components/ChatSidebar.tsx) · [Chat request helper](../../frontend/src/lib/chat-api.ts) · [Chat route and schema](../../backend/app/chat.py) · [Provider client](../../backend/app/openrouter.py)

## 5. Run and interpret the tests

Use Python 3.12 or newer and uv for the backend. The frontend guide supports Node 24 or 26 for local checks. Keep the Docker app running for Playwright. Run these commands from the root.

```bash
(cd backend && uv run --locked ruff check . && uv run --locked python -m pytest)
(cd frontend && npm ci && npm run lint && npm run typecheck && npm run test:unit)
(cd frontend && npx playwright install chromium && npm run test:e2e)
```

| Layer | Read this test | What a failure narrows down |
| --- | --- | --- |
| Pure function | `frontend/src/lib/kanban.test.ts` exercises `moveCard` with plain fixtures. | The order or destination calculation can be debugged without rendering React. |
| React component | `frontend/src/components/ChatSidebar.test.tsx` uses user events and mocked `fetch` responses. | Draft, history, pending UI, error messages, or unmount handling can be checked without Docker. |
| API integration | `backend/tests/test_chat.py` uses FastAPI's `TestClient`, temporary SQLite, and a mocked provider. | The actual request handler, validation, and persistence run together while provider outputs are controlled. |
| Browser | `frontend/tests/chat.spec.ts` uses the real browser and static export, with mocked board and chat calls. | This exposes rendering, layout, focus, and pointer issues that simulated DOM tests cannot measure. |
| Live smoke | `frontend/tests/chat-live.spec.ts` calls the actual provider through Docker on a disposable board. | This covers the full path and exposes provider failures independently of the mocked suites. |

Test at the lowest layer that reproduces the problem. For example, start with `uv run --locked python -m pytest tests/test_chat.py -k concurrent` from `backend/` to study a conflict. Interleaving is controlled by a mock provider callback that performs a manual save before returning its reply. To investigate a browser-only failure, run `npm run test:e2e -- tests/chat.spec.ts` from `frontend/` and open the retained trace with `npx playwright show-trace path/to/trace.zip`. For a live failure, start by reading the HTTP status and chat alert. This distinguishes a rejected provider output from a responsive layout issue. Use the documented disposable setup for real writes and live provider tests. [Frontend test instructions](../../frontend/AGENTS.md#development-and-tests) · [Verified results](../plans/archive/mvp.md#part-10--ai-chat-sidebar)

## 6. Practice in the codebase

Study the data path first (`kanban.ts`, `board.py`, `database.py`), then the UI (`BoardSession` and `KanbanBoard`), then chat and its tests. The glossary summarizes the terms that repeat in those files.

| Term | Where it appears |
| --- | --- |
| Snapshot | A board document and the revision at which it was read or saved. |
| Optimistic concurrency | Detecting a competing write when the `UPDATE` checks the expected revision. |
| Hydration | React connecting client behavior to the exported page. |
| Structured Outputs | Requesting a model reply in a supplied JSON Schema. |
| Test double | A controlled substitute, such as the provider response used by `test_chat.py`. |

1. Trace what happens when two tabs submit edits based on the same board revision. Locate the line that prevents a lost update and the line that protects the browser from a late response.
2. In a backend test, have the fake model create a card and then move a nonexistent card. Predict the response and inspect the saved revision. Then change the move to target a real card and compare the result.
3. In a component test, close the sidebar while the mock chat reply is pending, then reopen it. Repeat with an unmount in place of closing. Observe the difference in the pending request and history.

<details>
<summary>Expected results</summary>

1. The revision condition in `update_board` lets the first write win. `acceptSnapshot` prefers the newest observed revision in React.
2. An invalid target yields `502` and the original revision. A valid batch applies both changes and advances the revision once. Compare `test_invalid_operation_rejects_the_entire_batch` with `test_create_edit_and_move_commit_in_one_revision`.
3. Closing hides the same mounted component, so the pending reply can join its conversation. Unmounting aborts the client request and discards its result. Compare the collapse and abort cases in `ChatSidebar.test.tsx`.

</details>

The single signed-in demo user and the disposable browser history keep the exercises focused. As a follow-on design exercise, sketch where a per-user session store or persisted history would change the lifecycle. Use the [architecture limits](../architecture/overview.md#deployment-testing-and-limits) to distinguish the changes required for a hosted app from opportunities to practice with this local project.
