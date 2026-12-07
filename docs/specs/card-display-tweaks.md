# Card display tweaks specification

- Status: Implemented (2026-12-08)
- Extends: [MVP review fixes specification](mvp-review-fixes.md)
- Supersedes: [MVP review fixes, Acceptance criteria](mvp-review-fixes.md#acceptance-criteria), the criterion "nothing is shown in its details line"
- Plan: [Card display tweaks plan (archived)](../plans/archive/card-display-tweaks.md)

## Purpose

Adjust how cards look after the review fixes, based on user feedback.

## Requirements

- A card with empty details shows the placeholder "No details yet." in its details line. The placeholder is display only, and the saved details stay `""`.
- The Move button is hidden from sighted pointer users. Screen readers still announce it. It appears only while it has keyboard focus, so sighted keyboard users can see where focus is.

## Acceptance criteria

- A card added without details is saved with `""` and shows "No details yet."
- The Move button takes no visible space until it receives keyboard focus, and keyboard moves still work.
