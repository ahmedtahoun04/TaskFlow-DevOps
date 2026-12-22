# Interface contract

What the application promises to the deployment and monitoring setup.
If one of these values changes, the setup that uses it must change too.

## Runtime

| Item | Value |
|---|---|
| Compose service name | `app` |
| Port | `3000` |
| Image | `ghcr.io/ahmedtahoun04/taskflow-devops` |
| npm scripts | `start`, `lint`, `test` |

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | HTTP port, 1 to 65535 |
| `LOG_LEVEL` | `info` | Lowest level that is logged |
| `APP_OWNER` | `unknown` | Name added to every log line |
| `ENABLE_FAULT_INJECTION` | `false` | Enables the `X-Simulate` header |

The app exits with code 1 and a clear log message if `PORT` or `LOG_LEVEL` is invalid.

## API

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/tasks` (optional `?status=`) | 200 | 400 |
| POST | `/api/tasks` | 201 + `Location` | 400 |
| GET | `/api/tasks/:id` | 200 | 404 |
| PATCH | `/api/tasks/:id` | 200 | 400, 404 |
| DELETE | `/api/tasks/:id` | 204 | 404 |
| GET | `/health` | 200 | |
| GET | `/metrics` | 200 | |

Any request can also return 500 for an unexpected failure. Unknown paths and
unsupported methods return 404, and a body over 100 KB returns 413 (`BAD_REQUEST`).

Writable task fields; unknown fields are rejected:

- `title`: required on create, 1 to 200 characters after trimming
- `description`: optional, up to 2000 characters
- `status`: `todo` (default), `in_progress` or `done`

Tasks also have `id`, `createdAt` and `updatedAt`, which the server sets.

Responses use `{ "data": ... }`; the list also has `count`. Errors use:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [], "requestId": "..." } }
```

Codes: `VALIDATION_ERROR`, `INVALID_JSON`, `BAD_REQUEST`, `NOT_FOUND`, `INTERNAL_ERROR`.

When fault injection is enabled, task requests accept `X-Simulate: error`
(returns 500) or `X-Simulate: slow` (adds a 1.5 second delay).

## Metrics

| Name | Type | Labels |
|---|---|---|
| `http_requests_total` | counter | `method`, `route`, `status_code` |
| `http_request_duration_seconds` | histogram | `method`, `route`, `status_code` |
| `taskflow_tasks` | gauge | `status` |

`route` is the pattern (`/api/tasks/:id`), never the real URL. It is `unmatched`
when a request never reaches a route, such as unknown paths or malformed JSON.

`status_code` is `499` when the client disconnected before getting a response.

## Logs

One JSON object per line on stdout. Request lines contain `level`, `time`,
`service`, `owner`, `msg`, `requestId`, `method`, `path`, `route`, `statusCode`
and `durationMs`. Failed requests (5xx) also contain `err`.

Levels: `info` for normal requests, `warn` for 4xx (including 499), `error` for 5xx.
Successful `/health` and `/metrics` calls are `debug`, because they repeat constantly.
