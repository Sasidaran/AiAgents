from datetime import datetime

import pytest

from backend.app import create_app


@pytest.fixture()
def client(tmp_path):
    app = create_app(
        {
            "TESTING": True,
            "DATABASE": str(tmp_path / "tasks.sqlite3"),
        }
    )
    return app.test_client()


def create_task(client, title="Prepare the project plan"):
    return client.post("/api/tasks", json={"title": title})


def test_list_tasks_starts_empty(client):
    response = client.get("/api/tasks")

    assert response.status_code == 200
    assert response.json == {"tasks": []}


def test_create_task_trims_title_and_returns_task_shape(client):
    response = create_task(client, "  Prepare the project plan  ")

    assert response.status_code == 201
    task = response.json["task"]
    assert task["id"] == 1
    assert task["title"] == "Prepare the project plan"
    assert task["completed"] is False
    assert datetime.fromisoformat(task["created_at"]).utcoffset().total_seconds() == 0


@pytest.mark.parametrize(
    ("payload", "expected_code"),
    [
        ({}, "invalid_title"),
        ({"title": ""}, "invalid_title"),
        ({"title": " "}, "invalid_title"),
        ({"title": "x" * 121}, "invalid_title"),
        ([], "invalid_json"),
    ],
)
def test_create_task_rejects_invalid_title(client, payload, expected_code):
    response = client.post("/api/tasks", json=payload)

    assert response.status_code == 400
    assert response.json["error"]["code"] == expected_code
    assert response.json["error"]["message"]


def test_create_task_rejects_malformed_json(client):
    response = client.post(
        "/api/tasks", data="{", content_type="application/json"
    )

    assert response.status_code == 400
    assert response.json["error"]["code"] == "invalid_json"


def test_update_task_completes_and_reopens_task(client):
    task = create_task(client).json["task"]

    completed = client.patch(f"/api/tasks/{task['id']}", json={"completed": True})
    reopened = client.patch(f"/api/tasks/{task['id']}", json={"completed": False})

    assert completed.status_code == 200
    assert completed.json["task"]["completed"] is True
    assert reopened.status_code == 200
    assert reopened.json["task"]["completed"] is False


@pytest.mark.parametrize("payload", [{}, {"completed": 1}, {"completed": "true"}])
def test_update_task_requires_a_boolean(client, payload):
    task = create_task(client).json["task"]

    response = client.patch(f"/api/tasks/{task['id']}", json=payload)

    assert response.status_code == 400
    assert response.json["error"]["code"] == "invalid_completed"


def test_update_and_delete_return_not_found_for_missing_task(client):
    update = client.patch("/api/tasks/99", json={"completed": True})
    delete = client.delete("/api/tasks/99")

    assert update.status_code == 404
    assert update.json["error"]["code"] == "task_not_found"
    assert delete.status_code == 404
    assert delete.json["error"]["code"] == "task_not_found"


def test_delete_task_removes_it_from_list(client):
    task = create_task(client).json["task"]

    deleted = client.delete(f"/api/tasks/{task['id']}")
    listed = client.get("/api/tasks")

    assert deleted.status_code == 200
    assert deleted.json["task"]["id"] == task["id"]
    assert listed.json == {"tasks": []}


def test_unknown_api_route_uses_json_error_shape(client):
    response = client.get("/api/missing")

    assert response.status_code == 404
    assert response.json["error"]["code"] == "not_found"
