from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from os import environ
from pathlib import Path
from secrets import token_urlsafe

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.auth import DEMO_USERNAME
from app.auth import router as auth_router
from app.board import router as board_router
from app.chat import router as chat_router
from app.database import initialize_database

FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend" / "out"
DEFAULT_DATABASE_PATH = Path(__file__).resolve().parents[1] / "db.sqlite3"


def create_app(frontend_dir: Path = FRONTEND_DIR, *, database_path: Path | None = None) -> FastAPI:
    db_path = database_path or Path(environ.get("DATABASE_PATH", DEFAULT_DATABASE_PATH))

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        initialize_database(db_path, DEMO_USERNAME)
        yield

    app = FastAPI(title="Project Management MVP", lifespan=lifespan)
    app.state.database_path = db_path
    app.add_middleware(SessionMiddleware, secret_key=token_urlsafe(32), same_site="lax")
    app.include_router(auth_router)
    app.include_router(board_router)
    app.include_router(chat_router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    app.mount("/", StaticFiles(directory=frontend_dir, html=True))
    return app
