from pathlib import Path
from secrets import token_urlsafe

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.auth import router as auth_router

FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend" / "out"


def create_app(frontend_dir: Path = FRONTEND_DIR) -> FastAPI:
    app = FastAPI(title="Project Management MVP")
    app.add_middleware(SessionMiddleware, secret_key=token_urlsafe(32), same_site="lax")
    app.include_router(auth_router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    app.mount("/", StaticFiles(directory=frontend_dir, html=True))
    return app
