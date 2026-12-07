# Card display tweaks plan

- Status: Complete
- Spec: [Card display tweaks specification](../../specs/card-display-tweaks.md)
- Started: 2026-12-08
- Completed: 2026-12-08

## Constraints

- Frontend display only. No change to what is saved, the API or the data model.

## Approved decisions

- 2026-12-08: The user asked to show "No details yet." for empty details without saving it, and to show the Move button only to screen-reader users.
- The Move button uses `sr-only focus-visible:not-sr-only`. It stays hidden from pointer users and reappears while it has keyboard focus, so sighted keyboard users can see where focus is (WCAG 2.4.7). A button that is focusable but never visible would leave them focused on nothing they can see.
- The placeholder is italic so it reads as a hint, not as card content.

## Checklist

- [x] `KanbanCard` and `KanbanCardPreview` render "No details yet." when details are empty.
- [x] Move button visually hidden until keyboard focus.
- [x] Vitest: the empty-details case asserts that `""` is saved and the placeholder is shown.
- [x] Playwright: a new case checks that the Move button is clipped (`position: absolute`, `clip-path: inset(50%)`) on hover and shown (`static`, `none`) on Shift+Tab focus.
- [x] Updated `docs/design/ui.md`, `frontend/AGENTS.md`, the spec index and a superseded note in the review fixes spec.

## Verification

Run on 2026-12-08 with Node 24.22.3.

| Check | Result |
| --- | --- |
| ESLint, TypeScript check | Pass |
| Vitest | 21 passed |
| Playwright against the rebuilt Docker app | 14 passed, 3 skipped (opt-in live cases), in 3 consecutive full runs |
| Move-visibility and keyboard-move cases | 20 of 20 passed (10 repetitions each) |
| Backend ruff, pytest (unchanged, run for completeness) | Pass, 52 passed |

Notes:

- The first visibility test measured the bounding box and got 18 px instead of 1 px. Computed styles showed that `actionClass`'s padding and border override the padding and border reset in `sr-only`. The button was still fully hidden (`position: absolute`, `clip-path: inset(50%)`, `overflow: hidden`), so the test now asserts the clip and position, which are what make it hidden.
- In one full run the keyboard-move test failed (ArrowRight was ignored), although it had passed in isolation. Root cause: dnd-kit's `KeyboardSensor` attaches its keydown listener in a `setTimeout` after pickup, and the live-region announcement can render before that timer runs. The test now awaits a page `setTimeout` queued after the pickup. Timers with the same delay run in the order they were queued, so the listener is guaranteed to exist before the next key.
