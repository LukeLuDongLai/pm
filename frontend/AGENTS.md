# Frontend

The current frontend is a browser-only Kanban demo built with the Next.js App Router, React, TypeScript, Tailwind CSS and dnd-kit.

## Code map

- `src/app/page.tsx` renders `BoardSession` at `/`. It checks the FastAPI session and mounts `KanbanBoard` after sign-in. `src/app/layout.tsx` sets metadata and loads Manrope and Space Grotesk through `next/font/google`. `src/app/globals.css` defines the shared palette and base styles.
- `src/components/KanbanBoard.tsx` owns board state and drag events. It handles column renames, card creation and removal, and drag-and-drop within and across columns.
- `src/components/KanbanColumn.tsx` renders a droppable column, its editable title and sortable cards. `KanbanCard.tsx` renders a draggable card with a remove action, `KanbanCardPreview.tsx` renders the drag overlay, and `NewCardForm.tsx` handles card creation.
- `src/lib/kanban.ts` defines `BoardData`, `Column` and `Card`, the five-column and eight-card seed, ID generation, and the pure `moveCard` helper. Column `cardIds` arrays hold the visible order and reference the board’s card map.

The demo initializes the board from `initialData` in React state, so refreshing restores the sample board. Existing card text is read-only. Board persistence and chat are planned in [docs/PLAN.md](../docs/PLAN.md).

## Development and tests

Run commands from `frontend/` with Node 24 or 26.

- `npm ci` installs the locked dependencies.
- `npm run build` generates `out/` and downloads the configured Google fonts at build time. The root Docker build uses Node 26 and copies the export into the FastAPI runtime image. Use the Docker app for the sign-in flow, which requires the same-origin FastAPI routes.
- `npm run lint` runs ESLint.
- `npm run test:unit` runs Vitest. `src/lib/kanban.test.ts` covers move and reorder logic. `src/components/KanbanBoard.test.tsx` uses Testing Library in jsdom to cover board rendering, renaming a column, and adding and removing a card.
- `npx playwright install chromium` installs the test browser. Start the Docker app with `../scripts/start.sh`, then run `npm run test:e2e` to check sign-in and the board in Chromium. Playwright targets port 8000 by default. Set `PLAYWRIGHT_BASE_URL` to test another running instance.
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
