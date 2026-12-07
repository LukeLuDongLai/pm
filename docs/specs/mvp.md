# MVP specification

- Status: Baseline (implemented 2026-12-04)
- Plan: [MVP plan (archived)](../plans/archive/mvp.md)

## Purpose

This project is building a Project Management App: a local Kanban board for one signed-in user, with an AI chat that can change cards.

## Business requirements

- A user can sign in
- When signed in, the user sees a Kanban board representing their project
- The Kanban board has fixed columns that can be renamed
- The cards on the Kanban board can be moved with drag and drop, and edited
- There is an AI chat feature in a sidebar; the AI is able to create / edit / move one or more cards

## Limitations

- For the MVP, there will only be a user sign in (hardcoded to 'user' and 'password') but the database will support multiple users for future.
- For the MVP, there will only be 1 Kanban board per signed in user.
- For the MVP, this will run locally (in a docker container)

## Functional requirements

### Sign-in

- A fresh visit shows a sign-in form. Invalid credentials show an error.
- The demo credentials `user` / `password` unlock the board. A signed-in user has a sign-out control.
- Reloading the page keeps the session. Signing out clears the session and hides the board.

### Board

- On first startup the board has five columns in this order: Backlog, Discovery, In Progress, Review, Done. It holds all eight sample cards from the [shared seed](../../frontend/src/lib/sample-board.json).
- Users can rename columns. They can add, edit (title and details) and remove cards, and drag cards within and between columns, including into empty columns.
- Board changes persist across reload, sign-out and sign-in, and app restarts.
- A failed or conflicting save is shown to the user and leaves the saved board intact. After a conflict the latest saved board is shown, and the user decides whether to reapply their change.

### AI chat

- A chat sidebar answers questions about the saved board and can create, edit and move one or more cards in a single request.
- Confirmed AI changes appear on the board without a page reload and remain after one. A batch that fails leaves the board intact.
- Chat history stays in the current page's memory and clears on reload or sign-out.

## Business rules

- Each user owns at most one board.
- The five columns are fixed. Their IDs and order cannot change. Only their titles are editable.
- Every card belongs to exactly one column. A column's card order is the visible order.
- A card title must contain a non-whitespace character. Details may be empty.

The [data model](../architecture/data-model.md) gives the exact column IDs and validation rules.

## Acceptance criteria

These are the success criteria of the [MVP plan](../plans/archive/mvp.md), which records how each one was verified.

- The interactive board runs at `/` from the single container, and `/api/health` returns JSON.
- A fresh visit to `/` shows sign-in. The demo credentials unlock the board, and signing out clears the session and hides the board.
- The API reads and updates the signed-in user's board. Data survives stop and restart, and stale or invalid updates leave saved data intact.
- Each board action is reflected in the UI and SQLite. A failed or conflicting save is visible to the user and leaves the saved board intact.
- An authenticated chat request can answer a board question or perform one or more valid card changes. The response reflects the committed result, and failed batches leave the board intact.
- The user can chat about the board and have the AI create, edit or move cards. Confirmed changes appear without a page reload and remain after one, while chat starts fresh.
