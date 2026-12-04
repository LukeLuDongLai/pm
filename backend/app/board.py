import sqlite3
from typing import Annotated, Self

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.auth import require_username
from app.database import connect_database, update_board

router = APIRouter(prefix="/api/board")

COLUMN_IDS = ("col-backlog", "col-discovery", "col-progress", "col-review", "col-done")


class BoardPayload(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Card(BoardPayload):
    id: str
    title: str
    details: str


class Column(BoardPayload):
    id: str
    title: str
    cardIds: list[str]


class Board(BoardPayload):
    columns: list[Column]
    cards: dict[str, Card]

    @model_validator(mode="after")
    def validate_layout(self) -> Self:
        if tuple(column.id for column in self.columns) != COLUMN_IDS:
            raise ValueError("The five fixed columns must appear in order")
        for key, card in self.cards.items():
            if not key or card.id != key:
                raise ValueError("Each card must have a nonempty ID matching its key")
            if not card.title.strip():
                raise ValueError("Card titles must not be blank")

        placed = [card_id for column in self.columns for card_id in column.cardIds]
        unique = set(placed)
        if len(placed) != len(unique) or unique != self.cards.keys():
            raise ValueError("Each card must appear in exactly one column")
        return self


class BoardSnapshot(BoardPayload):
    board: Board
    revision: int = Field(ge=1, le=2**63 - 1)


def resolve_user_id(connection: sqlite3.Connection, username: str) -> int:
    user = connection.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone()
    if user is None:
        raise HTTPException(status_code=401, detail="Sign in required")
    return user[0]


def load_board(connection: sqlite3.Connection, user_id: int) -> BoardSnapshot:
    row = connection.execute(
        "SELECT board_json, revision FROM boards WHERE user_id = ?", (user_id,)
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Board not found")
    return BoardSnapshot(board=Board.model_validate_json(row[0]), revision=row[1])


def save_board(connection: sqlite3.Connection, user_id: int, snapshot: BoardSnapshot) -> BoardSnapshot:
    row = update_board(connection, user_id, snapshot.board.model_dump_json(), snapshot.revision)
    if row is None:
        exists = connection.execute(
            "SELECT 1 FROM boards WHERE user_id = ?", (user_id,)
        ).fetchone()
        if exists is None:
            raise HTTPException(status_code=404, detail="Board not found")
        raise HTTPException(status_code=409, detail="Board revision is out of date")
    return BoardSnapshot(board=snapshot.board, revision=row[1])


@router.get("")
def get_board(
    request: Request, response: Response, username: Annotated[str, Depends(require_username)]
) -> BoardSnapshot:
    with connect_database(request.app.state.database_path) as connection:
        user_id = resolve_user_id(connection, username)
        snapshot = load_board(connection, user_id)
    response.headers["Cache-Control"] = "no-store"
    return snapshot


@router.put("")
def put_board(
    snapshot: BoardSnapshot, request: Request, username: Annotated[str, Depends(require_username)]
) -> BoardSnapshot:
    with connect_database(request.app.state.database_path) as connection:
        user_id = resolve_user_id(connection, username)
        return save_board(connection, user_id, snapshot)
