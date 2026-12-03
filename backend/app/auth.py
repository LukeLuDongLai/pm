from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel

router = APIRouter(prefix="/api/auth")


class Credentials(BaseModel):
    username: str
    password: str


@router.post("/login")
async def login(credentials: Credentials, request: Request) -> dict[str, str]:
    if credentials.username != "user" or credentials.password != "password":
        raise HTTPException(status_code=401, detail="Invalid username or password")
    request.session["username"] = credentials.username
    return {"username": credentials.username}


@router.get("/session")
async def session(request: Request, response: Response) -> dict[str, str]:
    username = request.session.get("username")
    if username is None:
        raise HTTPException(status_code=401, detail="Sign in required")
    response.headers["Cache-Control"] = "no-store"
    return {"username": username}


@router.post("/logout", status_code=204)
async def logout(request: Request) -> Response:
    request.session.clear()
    return Response(status_code=204)
