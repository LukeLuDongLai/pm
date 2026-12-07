# 0004. Chat history is kept only in page memory

Status: Accepted (recorded after the MVP)

## Context

The chat sidebar sends earlier turns with each message so the model can follow a conversation.

## Decision

Chat history lives only in the `ChatSidebar` component state. It is not persisted. Each request sends the full history, and the history clears on reload or sign-out. Collapsing the sidebar keeps the component mounted, so the history survives that.

## Rationale

Not recorded. The MVP plan lists this as an approved decision (Part 1) but gives no reason.

## Consequences

- No server-side chat storage or schema is needed.
- A conversation cannot be resumed after a reload or on another device.
- When the sidebar unmounts, its pending request is aborted. The backend may still finish and save a request it had already accepted.

## Source

- [MVP plan, intro and Part 1](../../plans/archive/mvp.md#part-1--plan)
- [Architecture overview, AI request and write flow](../overview.md#ai-request-and-write-flow)
