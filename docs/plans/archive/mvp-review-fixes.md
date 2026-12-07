# MVP review fixes plan

- Status: Complete
- Spec: [MVP review fixes specification](../../specs/mvp-review-fixes.md)
- Started: 2026-12-07
- Completed: 2026-12-08

## Constraints

- Fix only findings F1 to F5 from the [v1.0.0 review](../../reviews/v1.0.0-mvp.md). The other findings are out of scope. F6 (the tracked test artifact) was fixed separately by the user in `2998b42`.
- No API or data model changes.

## Approved decisions

- 2026-12-07: The user asked for F1 to F5 to be fixed as the review proposed. That request is the approval of this plan.
- F1: the card compares the card it opened with the current card at submit time. On a mismatch it shows the conflict, keeps the draft and rebases, so a second save applies the draft.
- F3: a "Move" button inside each card is the keyboard drag handle (activator). Pointer drags still start anywhere on the card. Collision detection uses `pointerWithin` for pointer drags and `closestCorners` for keyboard drags, which have no pointer coordinates.
- F4: `engines` and `.nvmrc` without `engine-strict`, so that dependency engine ranges cannot break installs.
- F5: Ruff with its default rules and `line-length = 110`, which matches the existing code and keeps the reformat small. CI tests the backend on Python 3.12, the minimum supported version. The Docker image's Python 3.15 is covered by review finding F11, which is out of scope here.

## Part 1: Board fixes (F1, F2, F3)

- [x] F1: `KanbanCard` keeps the card as it was when editing started (`editedFrom`). At submit it compares that copy with the current card, and on a change it shows an in-card alert, keeps the draft and rebases.
- [x] F2: `CardForm` trims details. `handleAddCard` stores them as entered, without the "No details yet." placeholder. `KanbanCard` and `KanbanCardPreview` hide empty details.
- [x] F3: `KeyboardSensor` with `sortableKeyboardCoordinates`, a Move button as the activator carrying the sortable attributes (the card no longer has a button role), and `detectCollisions` choosing between pointer and keyboard targeting.
- [x] Updated `docs/design/ui.md`.

## Part 2: Tooling (F4, F5)

- [x] F4: `"engines": { "node": ">=24" }` in `frontend/package.json` and its lockfile root entry, and a root `.nvmrc` containing `24`.
- [x] F5: `ruff` in the backend dev group, configured in `pyproject.toml`. `ruff check --fix` sorted three import blocks, and `ruff format` reformatted four files with no behavior change. Added the `typecheck` script and `.github/workflows/ci.yml` (backend: ruff and pytest; frontend: lint, typecheck and Vitest; actions `checkout@v7`, `setup-node@v7`, `setup-uv@v10`).
- [x] Updated the README, `backend/AGENTS.md`, `frontend/AGENTS.md`, the architecture overview and the tutorial.

## Verification

Run on 2026-12-08 on macOS, with Node 24.22.3 and Python 3.12.0.

| Check | Result |
| --- | --- |
| `ruff check .`, `ruff format --check .` | Pass |
| pytest | 52 passed |
| `npm run lint`, `npm run typecheck` | Pass |
| Vitest | 21 passed (19 before, plus 2 new: empty details, edit conflict) |
| Regression check | With the F1 check disabled, the new conflict test fails. It passes once the check is restored. |
| Playwright against the rebuilt Docker app | 13 passed, 3 skipped (the opt-in live persistence and live chat cases) |
| New keyboard-move Playwright case | Passed in 5 of 5 repeated runs |

Notes:

- The first Playwright run failed to launch because the Chromium build required by the installed Playwright version was missing. `npx playwright install chromium` fixed it.
- The first version of the keyboard test failed. dnd-kit's `KeyboardSensor` attaches its keydown listener in a `setTimeout` after pickup, and Chrome runs queued input events before timers, so instantly scripted keys arrived before the listener existed. The test now waits for each live-region announcement before pressing the next key. Human keyboard use is not affected.
- The CI workflow was checked locally by running the same commands. It runs on GitHub after the next push.
