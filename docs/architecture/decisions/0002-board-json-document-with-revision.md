# 0002. One board JSON document per user, with revision-checked writes

Status: Accepted (recorded after the MVP)

## Context

Each user has one board: five fixed, ordered columns, with cards referenced by ID. The browser saves a board change, and so does the AI chat.

## Decision

SQLite stores each user's board as a single JSON document in `boards.board_json`, keyed by the owner's user ID, together with an integer `revision`. The board is always loaded and saved whole. A write is a conditional `UPDATE` that matches the expected revision and increments it (optimistic concurrency). A stale revision returns HTTP 409.

## Rationale

Storing the board as one document keeps card ordering in the same format the frontend uses, and lets SQLite commit a board change and its revision together. One document also keeps reads and writes simple for one small board.

## Consequences

- The frontend `BoardData` type and the backend Pydantic models describe the same document and must change together.
- The browser reloads the board after a 409. The user decides whether to reapply their change.
- Larger boards or card-level queries would make row-based storage and more granular updates worth evaluating. Allowing more than one board per user would mean changing the board key and adding board-level authorization.

## Source

- [Data model](../data-model.md)
- [Architecture overview, Data architecture](../overview.md#data-architecture)
- [MVP plan, Part 5](../../plans/archive/mvp.md#part-5--sqlite-design)
