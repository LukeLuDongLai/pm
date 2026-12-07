# Kanban Studio

A local project management app. One Docker container runs FastAPI, which serves the API under `/api` and the static Next.js export at `/`. Boards are stored in SQLite, and an AI chat sidebar calls OpenRouter. Requirements are in [docs/specs/](docs/specs/README.md). Setup, environment variables and run commands are in the [README](README.md).

## Documentation map

Read only what the task needs.

| Document | Read when |
| --- | --- |
| `backend/AGENTS.md`, `frontend/AGENTS.md`, `scripts/AGENTS.md` | Always, before changing anything in that directory. They hold the directory's commands and rules. |
| [README](README.md) | Setting up, running the app, configuring `.env`, running the full test suites |
| [Specifications](docs/specs/README.md) | Before adding or changing behavior, or when checking what is in scope |
| [Implementation plans](docs/plans/README.md) | Working on planned work: follow the active plan and its constraints |
| [Architecture overview](docs/architecture/overview.md) | Changes to the API, the frontend-backend contract, the AI flow, authentication or deployment |
| [Data model](docs/architecture/data-model.md) | Changes to the board format, validation or persistence |
| [Decision records](docs/architecture/decisions/README.md) | Before reversing or working around a recorded decision |
| [Code reviews](docs/reviews/) | Planning fixes or maintenance: open findings and their remediation status |
| [UI design](docs/design/ui.md) | UI work: colors, typography, layout, interaction patterns |
| [Tutorial](docs/guides/tutorial.md) | Learning the codebase. Not needed for routine changes. |
| [Documentation guidelines](docs/guidelines/) | Only when regenerating the architecture overview or the tutorial |

## Development workflow

1. Check the relevant spec. If a change adds or alters requirements, write or update a spec first, then a plan in `docs/plans/` that references it. Get approval before implementing.
2. Read the directory `AGENTS.md` before editing in that directory.
3. Implement, test as described below, then update the documentation the change affects (see Documentation lifecycle).

## Testing and quality

- Add or update tests at the lowest layer that reproduces the behavior: Vitest and Testing Library for frontend units and components, pytest with temporary SQLite databases for the backend, and Playwright against the running Docker app for browser behavior.
- Before finishing, run lint and the test suites for every area you changed, and report the results. Record verification results in the active plan.
- Repeatable tests mock OpenRouter. Live OpenRouter smoke checks are opt-in and run separately.
- Live Playwright cases write to the board they test. Run them only against a disposable, freshly seeded app (see `frontend/AGENTS.md`).

## Coding standards

1. Use latest versions of libraries and idiomatic approaches as of today
2. Keep it simple - NEVER over-engineer, ALWAYS simplify, NO unnecessary defensive programming. No extra features - focus on simplicity.
3. Be concise. Keep README minimal. IMPORTANT: no emojis ever
4. When hitting issues, always identify root cause before trying a fix. Do not guess. Prove with evidence, then fix the root cause.

## Repository rules

- The board is sent and stored as a whole `{board, revision}` snapshot. Keep `BoardData` in `frontend/src/lib/kanban.ts` and the Pydantic models in `backend/app/board.py` in step.
- `frontend/src/lib/sample-board.json` is the only seed. It seeds SQLite on first startup and feeds the frontend tests.
- Keep `frontend/package-lock.json` and `backend/uv.lock` in version control and in sync with their manifests. Check current stable versions and compatibility when adding or updating dependencies.
- Never commit `.env` or secrets. Keep `OPENROUTER_API_KEY` out of the image, the frontend and the logs.
- Use the existing palette and components described in the [UI design](docs/design/ui.md).

## Documentation lifecycle

| Category | Files | Rule |
| --- | --- | --- |
| Persistent instructions | `AGENTS.md`, directory `AGENTS.md`, `CLAUDE.md` | Lasting rules only. Keep them short. Task-specific constraints go in the plan. `CLAUDE.md` imports this file and holds only Claude Code-specific notes. |
| Living documentation | `README.md`, `docs/specs/`, `docs/architecture/`, `docs/design/`, `docs/guides/` | Update in the same change when behavior, the API, the data model, UI conventions, setup or commands change. Skip changes that do not affect what they describe. |
| Working documentation | Active plans in `docs/plans/` | Update while the work is in progress: checklist, approved decisions, verification results. |
| Historical records | `docs/plans/archive/`, superseded specs, accepted ADRs | Do not rewrite. Fix links only. To change one, supersede it with a new spec or ADR. |

- Record significant architectural decisions as ADRs. See [the decision records](docs/architecture/decisions/README.md).
- After a feature that changes the system design or the code paths the learning docs cover has been implemented and tested:
  1. Review the actual codebase and the plan.
  2. Update `docs/architecture/overview.md` following `docs/guidelines/architecture-guidelines.md`.
  3. Update `docs/guides/tutorial.md` following `docs/guidelines/tutorial-guidelines.md`.
  4. Verify both against the actual codebase, and avoid unnecessary duplication.
  5. Do not modify application code during this documentation pass.
