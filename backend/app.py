import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, current_app, g, jsonify, request
from werkzeug.exceptions import HTTPException

DATABASE_PATH = Path(__file__).with_name("tasks.sqlite3")


class InvalidJsonError(Exception):
    pass


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_mapping(DATABASE=str(DATABASE_PATH))
    if test_config:
        app.config.update(test_config)

    initialize_database(app)
    app.teardown_appcontext(close_database)

    @app.errorhandler(InvalidJsonError)
    def handle_invalid_json(_error):
        return api_error(400, "invalid_json", "A JSON object is required.")

    @app.get("/api/tasks")
    def list_tasks():
        rows = get_database().execute(
            "SELECT id, title, completed, created_at FROM tasks ORDER BY id"
        )
        return jsonify(tasks=[serialize_task(row) for row in rows])

    @app.post("/api/tasks")
    def create_task():
        data = read_json_object()
        title = data.get("title")
        if not isinstance(title, str) or not title.strip():
            return api_error(
                400, "invalid_title", "A task title is required."
            )

        title = title.strip()
        if len(title) > 120:
            return api_error(
                400,
                "invalid_title",
                "Task titles must be 120 characters or fewer.",
            )

        cursor = get_database().execute(
            "INSERT INTO tasks (title, created_at) VALUES (?, ?)",
            (title, datetime.now(timezone.utc).isoformat(timespec="seconds")),
        )
        get_database().commit()
        row = get_database().execute(
            "SELECT id, title, completed, created_at FROM tasks WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
        return jsonify(task=serialize_task(row)), 201

    @app.patch("/api/tasks/<int:task_id>")
    def update_task(task_id):
        data = read_json_object()
        completed = data.get("completed")
        if not isinstance(completed, bool):
            return api_error(
                400,
                "invalid_completed",
                "The completed field must be a boolean.",
            )

        database = get_database()
        cursor = database.execute(
            "UPDATE tasks SET completed = ? WHERE id = ?",
            (int(completed), task_id),
        )
        if cursor.rowcount == 0:
            return api_error(404, "task_not_found", "Task not found.")
        database.commit()
        row = database.execute(
            "SELECT id, title, completed, created_at FROM tasks WHERE id = ?",
            (task_id,),
        ).fetchone()
        return jsonify(task=serialize_task(row))

    @app.delete("/api/tasks/<int:task_id>")
    def delete_task(task_id):
        database = get_database()
        row = database.execute(
            "SELECT id, title, completed, created_at FROM tasks WHERE id = ?",
            (task_id,),
        ).fetchone()
        if row is None:
            return api_error(404, "task_not_found", "Task not found.")
        database.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        database.commit()
        return jsonify(task=serialize_task(row))

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        if request.path.startswith("/api/"):
            return api_error(
                error.code or 500,
                error.name.lower().replace(" ", "_"),
                error.description,
            )
        return error

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        app.logger.exception("Unhandled application error", exc_info=error)
        if request.path.startswith("/api/"):
            return api_error(
                500, "internal_server_error", "An unexpected error occurred."
            )
        return "An unexpected error occurred.", 500

    return app


def get_database():
    if "database" not in g:
        g.database = sqlite3.connect(current_database_path())
        g.database.row_factory = sqlite3.Row
    return g.database


def current_database_path():
    return current_app.config["DATABASE"]


def close_database(_error=None):
    database = g.pop("database", None)
    if database is not None:
        database.close()


def initialize_database(app):
    database_path = app.config["DATABASE"]
    if database_path != ":memory:":
        Path(database_path).parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(database_path)
    try:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
                completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
                created_at TEXT NOT NULL
            )
            """
        )
        connection.commit()
    finally:
        connection.close()


def read_json_object():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise InvalidJsonError()
    return data


def serialize_task(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "completed": bool(row["completed"]),
        "created_at": row["created_at"],
    }


def api_error(status, code, message):
    return jsonify(error={"code": code, "message": message}), status


if __name__ == "__main__":
    create_app().run(
        host=os.environ.get("FLASK_HOST", "127.0.0.1"),
        port=int(os.environ.get("FLASK_PORT", "5000")),
    )
