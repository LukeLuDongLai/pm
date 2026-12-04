import json
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.auth import require_username
from app.database import SAMPLE_BOARD_PATH, connect_database
from app.main import create_app

BOARD_URL = "/api/board"


def sign_in(client: TestClient) -> None:
    response = client.post("/api/auth/login", json={"username": "user", "password": "password"})
    assert response.status_code == 200


@pytest.fixture
def signed_in_client(client: TestClient) -> TestClient:
    sign_in(client)
    return client


def test_missing_database_is_created_and_seeded(app: FastAPI) -> None:
    database_path = app.state.database_path
    assert not database_path.exists()

    with TestClient(app) as client:
        sign_in(client)
        response = client.get(BOARD_URL)
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
        assert response.json() == {
            "board": json.loads(SAMPLE_BOARD_PATH.read_text(encoding="utf-8")),
            "revision": 1,
        }
        assert len(response.json()["board"]["cards"]) == 8
    assert database_path.is_file()


def test_board_endpoints_require_valid_session(client: TestClient) -> None:
    snapshot = {
        "board": json.loads(SAMPLE_BOARD_PATH.read_text(encoding="utf-8")),
        "revision": 1,
    }
    assert client.get(BOARD_URL).status_code == 401
    assert client.put(BOARD_URL, json=snapshot).status_code == 401

    client.cookies.set("session", "invalid")
    assert client.get(BOARD_URL).status_code == 401
    assert client.put(BOARD_URL, json=snapshot).status_code == 401


def test_restart_preserves_saved_board_without_reseeding(
    app: FastAPI, signed_in_client: TestClient, tmp_path: Path
) -> None:
    snapshot = signed_in_client.get(BOARD_URL).json()
    snapshot["board"]["cards"].clear()
    for column in snapshot["board"]["columns"]:
        column["cardIds"].clear()
    snapshot["board"]["columns"][0]["title"] = "Incoming"
    expected = {**snapshot, "revision": 2}

    response = signed_in_client.put(BOARD_URL, json=snapshot)
    assert response.status_code == 200
    assert response.json() == expected

    restarted = create_app(tmp_path / "static", database_path=app.state.database_path)
    with TestClient(restarted) as client:
        sign_in(client)
        assert client.get(BOARD_URL).json() == expected


def test_competing_saves_keep_the_first_commit(
    app: FastAPI, signed_in_client: TestClient
) -> None:
    with TestClient(app) as second:
        sign_in(second)
        first_snapshot = signed_in_client.get(BOARD_URL).json()
        second_snapshot = second.get(BOARD_URL).json()
        assert first_snapshot == second_snapshot
        first_snapshot["board"]["columns"][0]["title"] = "Incoming"
        second_snapshot["board"]["columns"][0]["title"] = "Planned"

        with ThreadPoolExecutor(max_workers=2) as pool:
            first = pool.submit(signed_in_client.put, BOARD_URL, json=first_snapshot)
            competitor = pool.submit(second.put, BOARD_URL, json=second_snapshot)
            responses = [first.result(), competitor.result()]

        assert sorted(response.status_code for response in responses) == [200, 409]
        winner = next(response.json() for response in responses if response.status_code == 200)
        assert winner["revision"] == 2
        assert second.get(BOARD_URL).json() == winner


@pytest.mark.parametrize(
    "change",
    [
        pytest.param(lambda board: board["columns"].reverse(), id="reordered-columns"),
        pytest.param(lambda board: board["columns"].pop(), id="missing-column"),
        pytest.param(
            lambda board: board["columns"][0].update(id="other"), id="changed-column-id"
        ),
        pytest.param(
            lambda board: board["columns"][0]["cardIds"].append("missing"),
            id="unknown-card-reference",
        ),
        pytest.param(
            lambda board: board["columns"][1]["cardIds"].append("card-1"),
            id="duplicate-placement",
        ),
        pytest.param(lambda board: board["columns"][0]["cardIds"].pop(), id="unplaced-card"),
        pytest.param(lambda board: board["cards"]["card-1"].update(id="other"), id="card-id-mismatch"),
        pytest.param(lambda board: board["cards"]["card-1"].update(title=" "), id="blank-card-title"),
        pytest.param(lambda board: board["cards"]["card-1"].update(details=123), id="invalid-details"),
    ],
)
def test_invalid_boards_leave_saved_board_intact(signed_in_client: TestClient, change) -> None:
    saved = signed_in_client.get(BOARD_URL).json()
    invalid = deepcopy(saved)
    change(invalid["board"])

    assert signed_in_client.put(BOARD_URL, json=invalid).status_code == 422
    assert signed_in_client.get(BOARD_URL).json() == saved


@pytest.mark.parametrize("revision", [0, "1", True, 2**63])
def test_invalid_revision_is_rejected(signed_in_client: TestClient, revision) -> None:
    saved = signed_in_client.get(BOARD_URL).json()
    assert signed_in_client.put(BOARD_URL, json={**saved, "revision": revision}).status_code == 422
    assert signed_in_client.get(BOARD_URL).json() == saved


def test_board_reads_and_writes_are_scoped_to_session_owner(
    app: FastAPI, signed_in_client: TestClient
) -> None:
    demo = signed_in_client.get(BOARD_URL).json()
    other_board = deepcopy(demo["board"])
    other_board["columns"][0]["title"] = "Second user's board"
    with connect_database(app.state.database_path) as connection:
        user = connection.execute("INSERT INTO users (username) VALUES ('second')")
        connection.execute(
            "INSERT INTO boards (user_id, board_json) VALUES (?, ?)",
            (user.lastrowid, json.dumps(other_board)),
        )

    spoofed = signed_in_client.put(BOARD_URL, json={**demo, "user_id": user.lastrowid})
    assert spoofed.status_code == 422
    assert signed_in_client.get(BOARD_URL).json() == demo

    # Simulate the session dependency for a future second account.
    app.dependency_overrides[require_username] = lambda: "second"
    other = signed_in_client.get(BOARD_URL).json()
    assert other == {"board": other_board, "revision": 1}
    other["board"]["columns"][0]["title"] = "Updated second board"
    response = signed_in_client.put(BOARD_URL, json=other)
    assert response.status_code == 200
    assert response.json() == {**other, "revision": 2}

    app.dependency_overrides.clear()
    assert signed_in_client.get(BOARD_URL).json() == demo
