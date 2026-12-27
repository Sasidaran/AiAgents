# Task board API contract

The frontend calls the API at `/api`. In development, Vite proxies these requests to the Flask server at `http://127.0.0.1:5000`.

## Task object

```json
{
  "id": 1,
  "title": "Prepare the project plan",
  "completed": false,
  "created_at": "2026-12-27T06:00:00+00:00"
}
```

- `id`: positive integer assigned by the server.
- `title`: trimmed, non-empty string, up to 120 characters.
- `completed`: boolean; new tasks start as `false`.
- `created_at`: UTC ISO-8601 timestamp.

## Endpoints

### `GET /api/tasks`

Return all tasks, oldest first.

**200**

```json
{ "tasks": [{ "id": 1, "title": "Prepare the project plan", "completed": false, "created_at": "2026-12-27T06:00:00+00:00" }] }
```

### `POST /api/tasks`

Create a task.

**Request**

```json
{ "title": "Prepare the project plan" }
```

**201**: `{ "task": { "...": "Task object" } }`

**400** for invalid JSON, missing/invalid title, or a title longer than 120 characters.

### `PATCH /api/tasks/{task_id}`

Set a task's completion state.

**Request**

```json
{ "completed": true }
```

**200**: `{ "task": { "...": "Updated task object" } }`

**400** for invalid JSON or a missing/non-boolean `completed` value. **404** if the task does not exist.

### `DELETE /api/tasks/{task_id}`

Delete a task.

**200**: `{ "task": { "...": "Deleted task object" } }`

**404** if the task does not exist.

## Error response

All API errors use this shape:

```json
{
  "error": {
    "code": "invalid_title",
    "message": "A task title is required."
  }
}
```

The HTTP status is the status specified for the endpoint. The frontend displays the `message` when available.
