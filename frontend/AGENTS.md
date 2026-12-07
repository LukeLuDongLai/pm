# Frontend

The frontend is a statically exported Kanban app built with the Next.js App Router, React, TypeScript, Tailwind CSS and dnd-kit.

## Code map

- `src/app/page.tsx` renders `BoardSession` at `/`. It checks the FastAPI session and mounts `KanbanBoard` after sign-in. `src/app/layout.tsx` sets metadata and loads Manrope and Space Grotesk through `next/font/google`. `src/app/globals.css` defines the shared palette and base styles.
- `src/components/KanbanBoard.tsx` loads and saves board snapshots through `src/lib/board-api.ts`. It allows one manual save at a time and accepts newer revisions from manual saves, chat, or a conflict refresh. On HTTP 401 it returns to sign-in. Unmounting the board aborts its in-flight requests.
- `src/components/ChatSidebar.tsx` keeps the draft and conversation in component state and calls `src/lib/chat-api.ts`. Collapsing the sidebar keeps it mounted. Reloading or signing out clears its state and aborts any pending response. A chat conflict refreshes the board and keeps the failed draft for retry.
- `src/components/KanbanColumn.tsx` renders a droppable column, its editable title and sortable cards. `KanbanCard.tsx` renders a draggable card with move (a keyboard drag handle that is visible only on keyboard focus), edit and remove actions, and detects changes to a card while it is being edited. `CardForm.tsx` handles card creation and editing, and `KanbanCardPreview.tsx` renders the drag overlay.
- `src/lib/kanban.ts` defines `BoardData`, `Column` and `Card`, ID generation, and the pure `moveCard` helper. Column `cardIds` arrays hold the visible order and reference the board’s card map. `src/lib/sample-board.json` supplies the SQLite seed and test data.

Follow the [UI design](../docs/design/ui.md) for the palette, typography, layout and interaction patterns (when edits save, drag targeting, conflict handling).

## Development and tests

Run commands from `frontend/` with Node 24 or 26. The root `.nvmrc` selects Node 24 (`nvm use`), and `package.json` declares `engines`. Older Node versions fail to start Vitest.

- `npm ci` installs the locked dependencies.
- `npm run build` generates `out/` and downloads the configured Google fonts at build time. The root Docker build uses Node 26 and copies the export into the FastAPI runtime image. Use the Docker app for the sign-in flow, which requires the same-origin FastAPI routes.
- `npm run lint` runs ESLint, and `npm run typecheck` runs the TypeScript check.
- `npm run test:unit` runs Vitest tests for board ordering, loading, editing, save failures, chat history and errors, and stale responses. Run one with `npx vitest run src/lib/kanban.test.ts -t "name"`.
- `npx playwright install chromium` installs the test browser. Start the Docker app with `../scripts/start.sh`, then run `npm run test:e2e`. Playwright targets port 8000 by default. Board interaction tests substitute their own board API responses so the regular suite can run against your app without changing its saved board. Run one file with `npx playwright test tests/chat.spec.ts`.
- To run the live persistence cases, point `PLAYWRIGHT_BASE_URL` at a disposable app with a freshly seeded SQLite volume and set `PLAYWRIGHT_PERSISTENCE=1`. These cases write to the board they test.
- To run the live AI chat case, point `PLAYWRIGHT_BASE_URL` at a separate disposable app with a freshly seeded SQLite volume and OpenRouter configured. Set `PLAYWRIGHT_LIVE_CHAT=1` and run `npm run test:e2e -- tests/chat-live.spec.ts`. This case sends the sample board and test conversation to OpenRouter and changes the test board.
- `npm run test:all` runs both test suites.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
