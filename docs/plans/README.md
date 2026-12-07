# Implementation plans

A plan says how a specification will be built, verified and accepted. Requirements belong in the [specifications](../specs/README.md), not in plans.

## Active plans

None.

## Archived plans

| Plan | Spec | Completed |
| --- | --- | --- |
| [MVP](archive/mvp.md) | [MVP specification](../specs/mvp.md) | 2026-12-04 |
| [MVP review fixes](archive/mvp-review-fixes.md) | [MVP review fixes specification](../specs/mvp-review-fixes.md) | 2026-12-08 |
| [Card display tweaks](archive/card-display-tweaks.md) | [Card display tweaks specification](../specs/card-display-tweaks.md) | 2026-12-08 |

## Conventions

- Name a new plan `docs/plans/<feature-slug>.md`, using the same slug as its spec where one exists.
- Start each plan with a metadata block:

  ```markdown
  - Status: Draft | Approved | In progress | Complete
  - Spec: <spec link>
  - Started: YYYY-MM-DD
  - Completed: YYYY-MM-DD (once complete)
  ```

- Record any constraints specific to the task in the plan itself, for example "documentation only" or "no dependency changes". Repository-wide rules stay in `AGENTS.md`.
- Break the work into parts. Give each part checklist steps, success criteria, and a note of what was verified and the results.
- Get the plan approved before implementation starts, and record later approved decisions in the plan.
- When a plan is complete, set `Status: Complete`, add `Completed`, move it to `archive/`, add it to the table above and set its spec's status to `Implemented`.
- Archived plans are historical records. Do not edit them except to fix links after files move.
