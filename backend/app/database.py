import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from pathlib import Path

SAMPLE_BOARD_PATH = Path(__file__).resolve().parents[2] / "frontend/src/lib/sample-board.json"

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS boards (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    board_json TEXT NOT NULL CHECK (json_valid(board_json)),
    revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1)
);
"""


@contextmanager
def connect_database(path: Path) -> Iterator[sqlite3.Connection]:
    with closing(sqlite3.connect(path)) as connection, connection:
        connection.execute("PRAGMA foreign_keys = ON")
        yield connection


def initialize_database(path: Path, demo_username: str) -> None:
    sample_board = SAMPLE_BOARD_PATH.read_text(encoding="utf-8")
    with connect_database(path) as connection:
        connection.executescript(SCHEMA)
        connection.execute(
            "INSERT INTO users (username) VALUES (?) ON CONFLICT (username) DO NOTHING",
            (demo_username,),
        )
        connection.execute(
            """
            INSERT INTO boards (user_id, board_json)
            VALUES ((SELECT id FROM users WHERE username = ?), ?)
            ON CONFLICT (user_id) DO NOTHING
            """,
            (demo_username, sample_board),
        )


def update_board(
    connection: sqlite3.Connection, user_id: int, board_json: str, expected_revision: int
) -> tuple[str, int] | None:
    return connection.execute(
        """
        UPDATE boards
        SET board_json = ?, revision = revision + 1
        WHERE user_id = ? AND revision = ?
        RETURNING board_json, revision
        """,
        (board_json, user_id, expected_revision),
    ).fetchone()
