# Data model: SQLite board persistence

SQLite stores one board JSON document per user. The board is loaded and saved as a whole. This keeps card ordering in the same format as the frontend and lets SQLite commit a board change and its revision together. See [ADR 0002](decisions/0002-board-json-document-with-revision.md).

## Tables and ownership

```sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS boards (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    board_json TEXT NOT NULL CHECK (json_valid(board_json)),
    revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1)
);
```

Each connection enables `PRAGMA foreign_keys = ON`. A board's primary key is its owner's user ID, so a user can own at most one board. FastAPI resolves the username from the signed session to a user ID and scopes each query to that ID. A request without a valid session returns HTTP 401. Board requests carry the board and revision where needed. The server takes the owner from the session. The login route validates the demo credentials.

## Board JSON

The document uses the [frontend board format](../../frontend/src/lib/kanban.ts). The top-level `columns` array holds ordered objects with `id`, `title` and `cardIds`. The top-level `cards` object maps card IDs to objects with `id`, `title` and `details`. The order of each column's `cardIds` is the visible card order.

| Fixed column ID | Initial title | Initial cards in order |
| --- | --- | --- |
| `col-backlog` | Backlog | `card-1`, `card-2` |
| `col-discovery` | Discovery | `card-3` |
| `col-progress` | In Progress | `card-4`, `card-5` |
| `col-review` | Review | `card-6` |
| `col-done` | Done | `card-7`, `card-8` |

FastAPI validates the full document before writing it. It requires exactly these five column IDs in this order, and enforces these rules:

- Column titles are editable strings. An empty column has an empty `cardIds` array.
- Card IDs are nonempty strings, unique within a board, and equal to their keys in the card map.
- Each card appears in exactly one column. Missing references, duplicate placements and unplaced cards are rejected.
- A card title must contain a non-whitespace character. Details are strings and may be empty.

SQLite's JSON constraint checks syntax. The application checks the board rules.

## Startup and seed data

Compose mounts the `kanban-data` volume at `/data`, where the app stores `/data/kanban.sqlite3`. On startup the app opens the file, creating it if needed, and initializes the schema. In one transaction it inserts the demo user and board if they are missing. The board starts at revision 1 with all eight sample cards from the [shared seed fixture](../../frontend/src/lib/sample-board.json), including their titles, details and placements.

A restart opens the same file and keeps the saved board, even if the user removed every sample card. The stop script runs `docker compose down`, which keeps named volumes. Outside Docker the default path is `backend/db.sqlite3`. `DATABASE_PATH` selects another file. More users could each get their own board row. The MVP login authenticates only the demo account.

To check the database file in the running container, run this from the repository root:

```bash
docker compose exec app ls -l /data/kanban.sqlite3
```

## Saving changes

`GET /api/board` returns an object with the signed-in user's `board` and `revision`. `PUT /api/board` accepts the same shape, holding the complete board and the revision it was based on. It returns the saved board and its new revision. Invalid payloads return HTTP 422. After validation the app updates the row conditionally in one transaction:

```sql
UPDATE boards
SET board_json = ?, revision = revision + 1
WHERE user_id = ? AND revision = ?
RETURNING board_json, revision;
```

The parameters are the validated board JSON, the signed-in user's ID, and the revision the change is based on. A manual save uses the revision the browser sends. The chat API uses the revision it loaded before calling OpenRouter and saves the whole batch in one update. When two writes both start from revision 1, the first creates revision 2. The second matches zero rows and receives HTTP 409. After a conflict on a manual save, the browser fetches and shows the latest snapshot, so the user can decide whether to reapply their change.
