# 0005. Signed cookie session with a key generated at startup

Status: Accepted (recorded after the MVP)

## Context

The MVP has one hardcoded demo account (`user` / `password`) and runs locally over loopback HTTP.

## Decision

FastAPI validates the demo credentials and stores the username in a signed, HTTP-only session cookie with `SameSite=Lax` (Starlette `SessionMiddleware`). The app factory generates the signing key at process startup. The board and chat handlers resolve the owner from the session, never from the request body.

## Rationale

The plan specifies an HTTP-only, signed session cookie with SameSite protection for local use. The hardcoded credentials, loopback HTTP and a key generated at startup are all suitable for local use.

## Consequences

- Reloading the page keeps the session. Restarting the backend signs everyone out.
- A hosted deployment would first need real identity, HTTPS with secure cookies and a stable signing secret.

## Source

- [MVP plan, Part 4](../../plans/archive/mvp.md#part-4--demo-sign-in)
- [Architecture overview, HTTP and authorization](../overview.md#http-and-authorization) and [Deployment, testing, and limits](../overview.md#deployment-testing-and-limits)
