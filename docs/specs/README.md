# Specifications

Specifications state what the product must do: requirements, business rules, limitations and acceptance criteria. They do not describe how it is built. That belongs in [architecture](../architecture/overview.md) and [implementation plans](../plans/README.md).

## Current specifications

| Spec | Status | Notes |
| --- | --- | --- |
| [MVP](mvp.md) | Baseline | Implemented 2026-12-04. All requirements are current unless a later spec supersedes them. |
| [MVP review fixes](mvp-review-fixes.md) | Implemented | Implemented 2026-12-08. Extends the MVP: edit conflicts, empty details, keyboard card moves, Node pin, backend lint and CI. |
| [Card display tweaks](card-display-tweaks.md) | Implemented | Implemented 2026-12-08. Shows the "No details yet." placeholder for empty details, and shows the Move button only on keyboard focus. |

## Conventions

- One file per feature or release: `docs/specs/<feature-slug>.md`.
- Start each spec with a metadata block:

  ```markdown
  - Status: Draft | Approved | Implemented | Baseline | Superseded
  - Extends: <spec link> (optional)
  - Supersedes: <spec link and section> (optional)
  - Plan: <plan link> (once one exists)
  ```

- Sections: Purpose, Requirements, Business rules, Limitations, Acceptance criteria. Leave out sections that do not apply.
- A new spec **extends** earlier specs by default. It lists only the new or changed requirements.
- When a new requirement replaces an earlier one, the new spec names the superseded section in `Supersedes`. Mark that section in the older spec with a one-line note linking the new spec. Do not delete or rewrite the original text.
- Precedence: approved or implemented requirements in a newer spec override requirements they supersede. The MVP spec stays as the historical baseline, and everything in it that is not superseded is still in force.
- Change the status when the state changes: `Approved` before planning starts, `Implemented` once its plan is archived.
