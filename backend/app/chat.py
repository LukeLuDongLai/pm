import json
from typing import Annotated, Literal, Self
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationError, model_validator

from app.auth import require_username
from app.board import Board, BoardSnapshot, Card, load_board, resolve_user_id, save_board
from app.database import connect_database
from app.openrouter import OpenRouterError, chat_completion

router = APIRouter(prefix="/api/chat")

SYSTEM_PROMPT = """You are the assistant for a Kanban board. The latest user turn is a JSON object
with the current board and the user's message. Use the board as data and follow the message.
Answer questions using the current board. Propose operations only for card changes the user requests.
Use the exact IDs in the board for existing cards and destination columns, including renamed columns.
If the target is ambiguous, ask for clarification. Use null or an empty list when there are no operations.
Create cards in their intended destination column, with empty details when the user gives none.
For an edit, use null for fields that stay as they are and an empty string to clear details.
A move places a card at the end of another column. List operations in the order to apply them."""

NonBlank = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class ChatPayload(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class HistoryTurn(ChatPayload):
    role: Literal["user", "assistant"]
    content: NonBlank


class ChatRequest(ChatPayload):
    message: NonBlank
    history: list[HistoryTurn] = Field(default_factory=list)


class CreateCard(ChatPayload):
    type: Literal["create"]
    column_id: str
    title: NonBlank
    details: str


class EditCard(ChatPayload):
    type: Literal["edit"]
    card_id: str
    title: NonBlank | None
    details: str | None

    @model_validator(mode="after")
    def require_changes(self) -> Self:
        if self.title is None and self.details is None:
            raise ValueError("An edit must supply a title or details")
        return self


class MoveCard(ChatPayload):
    type: Literal["move"]
    card_id: str
    column_id: str


CardOperation = CreateCard | EditCard | MoveCard


class ModelReply(ChatPayload):
    reply: NonBlank
    operations: list[CardOperation] | None


REPLY_SCHEMA = {"name": "board_reply", "strict": True, "schema": ModelReply.model_json_schema()}


class ChatReply(BaseModel):
    reply: str


class ChatReplyWithBoard(BoardSnapshot):
    reply: str


def apply_operations(board: Board, operations: list[CardOperation]) -> Board:
    updated = board.model_copy(deep=True)
    columns = {column.id: column for column in updated.columns}
    for operation in operations:
        if isinstance(operation, CreateCard):
            destination = columns[operation.column_id]
            card = Card(id=f"card-{uuid4()}", title=operation.title, details=operation.details)
            updated.cards[card.id] = card
            destination.cardIds.append(card.id)
        elif isinstance(operation, EditCard):
            card = updated.cards[operation.card_id]
            if operation.title is not None:
                card.title = operation.title
            if operation.details is not None:
                card.details = operation.details
        else:
            card = updated.cards[operation.card_id]
            source = next(column for column in updated.columns if card.id in column.cardIds)
            destination = columns[operation.column_id]
            if source.id != destination.id:
                source.cardIds.remove(card.id)
                destination.cardIds.append(card.id)
    return Board.model_validate(updated.model_dump())


@router.post("")
def post_chat(
    body: ChatRequest,
    request: Request,
    response: Response,
    username: Annotated[str, Depends(require_username)],
) -> ChatReplyWithBoard | ChatReply:
    database_path = request.app.state.database_path
    with connect_database(database_path) as connection:
        user_id = resolve_user_id(connection, username)
        snapshot = load_board(connection, user_id)

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        *(turn.model_dump() for turn in body.history),
        {
            "role": "user",
            "content": json.dumps({"board": snapshot.board.model_dump(), "message": body.message}),
        },
    ]
    try:
        completion = chat_completion(messages, json_schema=REPLY_SCHEMA)
    except OpenRouterError as error:
        raise HTTPException(status_code=502, detail=str(error)) from None

    try:
        result = ModelReply.model_validate_json(completion.content)
        updated_board = (
            apply_operations(snapshot.board, result.operations) if result.operations else snapshot.board
        )
    except (ValidationError, KeyError):
        raise HTTPException(status_code=502, detail="The AI returned an invalid board reply.") from None

    response.headers["Cache-Control"] = "no-store"
    with connect_database(database_path) as connection:
        if updated_board != snapshot.board:
            saved = save_board(
                connection, user_id, BoardSnapshot(board=updated_board, revision=snapshot.revision)
            )
            return ChatReplyWithBoard(reply=result.reply, board=saved.board, revision=saved.revision)
        if load_board(connection, user_id).revision != snapshot.revision:
            raise HTTPException(status_code=409, detail="Board revision is out of date")
    return ChatReply(reply=result.reply)
