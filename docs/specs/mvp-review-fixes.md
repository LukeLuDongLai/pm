# MVP review fixes specification

- Status: Implemented (2026-12-08)
- Extends: [MVP specification](mvp.md)
- Plan: [MVP review fixes plan (archived)](../plans/archive/mvp-review-fixes.md)

## Purpose

Fix the board defects and gaps found in the [v1.0.0 code review](../reviews/v1.0.0-mvp.md) (findings F1 to F5), and add keyboard access to card moves.

## Requirements

### Board

- If a card changes while the user is editing it, for example through AI chat, saving the form does not silently replace the newer version. The user is told that the card changed and keeps their draft. Saving again applies the draft to the latest version.
- Card details are stored as entered, after trimming surrounding whitespace. A card added without details has empty details, as an AI-created card does. No placeholder text is stored.
- Each card has a move control that keyboard users can focus. Space or Enter picks the card up, the arrow keys move it within and between columns, Space or Enter drops it, and Escape cancels. The control's instructions match what the keys do.

### Development

- The repository states the Node version it supports, and version managers can select it automatically.
- Backend code passes a linter and formatter check, and continuous integration runs the backend and frontend checks on every push and pull request.

## Acceptance criteria

- Editing a card that chat changed in the meantime shows a conflict message, keeps the draft, and does not save until the user saves again.
- A card added without details is saved with `""`, and nothing is shown in its details line.
  - Superseded by [Card display tweaks](card-display-tweaks.md): the card shows the placeholder "No details yet."
- A card can be moved to another column using only the keyboard, and the move is saved.
- `ruff check`, `ruff format --check`, pytest, ESLint, the TypeScript check and Vitest all pass, locally and in CI.
