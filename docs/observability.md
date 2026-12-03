# Observability

How problems in the browser become visible to the team.

## 1. Frontend logger (`src/logger.js`)

| Function | Browser console | Sent to the backend |
|---|---|---|
| `logInfo` | yes | no (every API call, poll and stream tick is info; sending them doubled request volume) |
| `logWarn` | yes | yes, `POST /api/log/frontend` level `warn` |
| `logError` | yes | yes, level `error` |

Sending is fire-and-forget: a failed log request is ignored and never breaks the app. The backend writes these lines
to its Log Portal under `logs/system/frontend/` and groups `error` reports in the System Monitor's error list
(backend [`docs/observability.md`](https://github.com/nymul-islam-moon/nuronixis-backend/blob/develop/docs/observability.md)).
The relay is rate limited on the backend (default 120 per minute per IP) and clips long messages.

## 2. What is reported automatically

- Uncaught errors (`window.onerror`) and unhandled promise rejections, with message and stack (`src/App.jsx`).
- Every failed API call through `_apiFetch` (`src/api/core.js`): a warning with the label, status and server message.

Never put tokens, passwords or customer data into a log context.

## 3. User-facing errors

- API errors show the server's `message` in `ErrorAlert` (`components/Alert.jsx`); tables show the error with a
  Retry button (`components/DataTable.jsx`).
- A network failure shows "Failed to connect to server. Make sure the backend is running." (`safeFetch`).
- While the backend restarts, the production nginx answers with a JSON 503 ("restarting for an update"), which the
  same error path shows.

## 4. Live status in the UI

- Console → System Monitor (`/console/system`) shows backend health, workers, logs, grouped errors, storage, tokens
  and scheduled jobs from `/api/ops/*` and `/api/admin/*`.
- The AI health banner (`components/AiHealthBanner.jsx`, `hooks/useAiHealth.js`) warns when the OpenAI key is down.

## 5. Debugging checklist

1. Browser DevTools console: every API call is logged as `[FRONTEND] [API →] …` / `[API ✓]` / `[API ✗]`.
2. Network tab: check the response's `message` and the `X-Request-ID` header; give that id to whoever reads the
   backend logs.
3. `curl -sI http://localhost:3001` and `curl -s http://localhost:8000/health` to see which side is down
   (read-only; never restart containers as an agent).
