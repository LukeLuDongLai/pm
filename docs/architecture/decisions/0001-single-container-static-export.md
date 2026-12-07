# 0001. One container serves the API and the static frontend

Status: Accepted (recorded after the MVP)

## Context

The MVP has to run locally in a Docker container. The frontend is a Next.js app and the backend is FastAPI.

## Decision

One container runs Uvicorn and FastAPI. The Docker build produces a static Next.js export (`output: "export"`), and FastAPI mounts it at `/` after registering the `/api` routes.

## Rationale

The single-container choice comes from the MVP requirements. Because the static app and the API share an origin, the browser can use relative `/api` URLs and its session cookie. A separate Next.js server would only help if the frontend needed server rendering on each request. The page builds statically and loads user-specific data after hydration.

## Consequences

- Sign-in only works through the FastAPI app, not through `next dev`.
- API routes have to be registered before the root static mount.
- If assets were ever hosted separately, someone would first have to decide on the session origin and routing.

## Source

- [MVP specification, Limitations](../../specs/mvp.md#limitations)
- [Architecture overview, Runtime and technology choices](../overview.md#runtime-and-technology-choices)
- [MVP plan, Part 3](../../plans/archive/mvp.md#part-3--serve-the-frontend)
