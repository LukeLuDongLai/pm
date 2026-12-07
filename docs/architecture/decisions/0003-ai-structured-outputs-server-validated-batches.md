# 0003. AI card changes use Structured Outputs and server-validated atomic batches

Status: Accepted (recorded after the MVP)

## Context

The AI chat has to answer questions about the board and create, edit or move one or more cards. Model output can be malformed or point at cards that do not exist, and the board can change while the model is still responding.

## Decision

- `POST /api/chat` sends the conversation and the saved board to OpenRouter. It requests a strict JSON Schema (Structured Outputs) and requires a provider that supports it. The default model is `openrouter/free`, and `OPENROUTER_MODEL` can override it.
- The schema contains a reply and an optional list of `create`, `edit` and `move` operations. The backend validates the reply again, applies the operations in order to a copy of the board, generates IDs for new cards and validates the whole result.
- A valid batch is committed in one revision, using the revision that was read before the model call.

## Rationale

The application, not the model, owns the interpretation and persistence of the model's output. Validating the whole batch against the board means one invalid operation can never leave the board partly changed.

The MVP plan does not record why OpenRouter and `openrouter/free` were chosen.

## Consequences

- Invalid provider output returns HTTP 502. A competing write returns HTTP 409. In both cases the saved board is unchanged.
- The free router may send successive requests to different models, so live replies can vary. One live rerun during the MVP returned invalid output and was rejected.
- Every call sends the board and the conversation to an external service. A hosted deployment would need an explicit policy for that.

## Source

- [Architecture overview, AI request and write flow](../overview.md#ai-request-and-write-flow)
- [MVP plan, Part 8](../../plans/archive/mvp.md#part-8--openrouter-connectivity) and [Part 9](../../plans/archive/mvp.md#part-9--board-aware-ai-backend)
