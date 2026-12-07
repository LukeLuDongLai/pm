# UI design

Visual and interaction conventions for Kanban Studio. Reuse the existing tokens and components before adding new ones. The tokens are defined in [globals.css](../../frontend/src/app/globals.css).

## Color scheme

- Accent Yellow: `#ecad0a` - accent lines, highlights
- Blue Primary: `#209dd7` - links, key sections
- Purple Secondary: `#753991` - submit buttons, important actions
- Dark Navy: `#032147` - main headings
- Gray Text: `#888888` - supporting text, labels

These colors are the CSS variables `--accent-yellow`, `--primary-blue`, `--secondary-purple`, `--navy-dark` and `--gray-text`. Supporting tokens: `--surface` (`#f7f8fb`, page background), `--surface-strong` (`#ffffff`), `--stroke` (navy at 8% opacity, borders) and `--shadow` (raised panels). Components use them through Tailwind arbitrary values, for example `text-[var(--navy-dark)]`.

## Typography

[layout.tsx](../../frontend/src/app/layout.tsx) loads two fonts through `next/font/google`. They are downloaded at build time and self-hosted.

- Space Grotesk (`--font-display`, the `.font-display` class): headings, column titles, card titles.
- Manrope (`--font-body`): body text and the default sans font.

Small labels use uppercase text with wide letter spacing in Gray Text.

## Layout

- The board shows the five columns in one row from the `lg` breakpoint.
- The chat sidebar starts collapsed. On wide screens (`xl`) it sits beside the board in a 20rem column. On smaller screens it appears above the board.
- A card switches between a stacked and a side-by-side action layout based on its own width (container query `@min-[11.5rem]`), not on the viewport.
- Section headings carry a short Accent Yellow bar.
- Verified widths: desktop 1440 px and mobile 390 px (Chromium).

## Interaction patterns

- Column titles save on Enter or blur. Card forms save on submit. A form that stays open after a failed save keeps its draft.
- Card forms trim the title and details. Empty details are stored as `""`, and the card shows the placeholder "No details yet." in italics. The placeholder is never saved.
- If chat changes a card while its edit form is open, saving shows a conflict message inside the card and keeps the draft. Saving again replaces the latest version with the draft.
- Pointer drags start anywhere on a card. Their targets follow the pointer (`pointerWithin`), including near the edge of an empty column. Corner-distance targeting was replaced because it could favor a nearby card while the pointer was inside the target column. Keyboard drags have no pointer, so they use the nearest card or column (`closestCorners`).
- Only drops that change the board send a save. Cancelled or unchanged drops send nothing.
- Only one manual save runs at a time, and the board is disabled while it is saving. After a conflict the board shows the latest saved version. If that refresh fails, editing stays disabled until the user reloads the board.
- Closing the chat sidebar keeps its draft and conversation. After a chat conflict the board refreshes and the failed draft stays available to retry.

## Accessibility

- Each card has a Move button, which is the keyboard drag handle. It is visually hidden (`sr-only`) and appears only while it has keyboard focus (`focus-visible:not-sr-only`), so pointer users never see it while sighted keyboard users can see where focus is. Space or Enter picks the card up, the arrow keys move it within and between columns, Space or Enter drops it, and Escape cancels. The card itself has no button role, so its Edit and Remove buttons are not nested inside another control.
- The drag context uses a stable React ID so Move buttons keep their drag instructions across hydration.
- The chat transcript is a labelled `log` region, and the sidebar toggle on the board exposes `aria-expanded`.
- The chat composer shows a Blue Primary focus outline.
