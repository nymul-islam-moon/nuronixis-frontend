# API

What the frontend expects from the backend and how it calls it. The authoritative endpoint list (methods, auth,
paging) is the backend's
[`docs/api.md`](https://github.com/nymul-islam-moon/nuronixis-backend/blob/develop/docs/api.md); which screen calls which
endpoint is in [api-usage.md](api-usage.md).

## 1. Base URL

`VITE_API_URL` (build time), default `http://localhost:8000`; production `https://api.nuronixis.com`
(`docker-compose.yml` build args). Defined as `BASE` in `src/api/core.js`.

## 2. Response contract

Every JSON response has the backend envelope:

```jsonc
{ "success": true,  "message": "…", "data": { … } }                      // ok()
{ "success": true,  "message": "…", "data": { "items": [ … ],
  "pagination": { "count": 57, "offset": 20, "limit": 20, "has_next": true } } }   // paginated()
{ "success": false, "message": "Shown to the user.", "errors": [ { "field": "…", "message": "…" } ] }
```

- Helpers return `data.data` on success and throw `new Error(data.message)` on `success: false` or a non-2xx status,
  so screens show the server's message. Some helpers also read `errors[0].message` or FastAPI's `detail`.
- `fetchList` (`src/api/list.js`) requires `items` + `pagination` and throws `"<path> did not return a paginated
  list."` otherwise.
- A 401 becomes `Error("UNAUTHORIZED")` (after one refresh attempt in `authedFetch`).

## 3. Calling conventions

| Need | Use |
|---|---|
| Authenticated call | `authedFetch(url, opts, "admin" | "page")` or `adminFetch` (adds the token, refreshes once on 401, retries) |
| A paged table | `fetchList(path, { offset, limit, q, sort, order, ...filters }, { kind, signal })` via `useServerTable` |
| Staff JSON call with the server's message as error | `_staff(path, { method, body })` |
| Admin GET / write | `_adminGet(path)`, `_adminSend(method, path, body)` |
| Page-owner JSON | `_pageJson(res, fallback)` |
| File download | `_downloadInvoicePdf(url, kind)`, `utils/download.js` |
| Live progress | `streamPageJobProgress` / `streamAdminJobProgress` (SSE via stream ticket, polling fallback every 2 s) |

New endpoints get one function in the matching `src/api/<area>.js`, exported from `src/api/index.js`. Screens never
call `fetch` directly.

## 4. Table requests

`src/lib/serverTable.js` turns the table state into the request:

```
URL state:  ?page=2&size=50&q=shirt&sort=name&order=asc&<filter>=<value>
Request:    offset=(page-1)*size  limit=size  q  sort  order  <filters>
```

Page sizes 10 / 20 / 50 / 100 (the backend caps `limit` at 100). Search is capped at 100 characters. The `sort` value
must be one of the endpoint's allowed fields (else the backend answers 422).

## 5. Authentication endpoints used

| Endpoint | Body | Response `data` |
|---|---|---|
| `POST /api/auth/admin/login` | `{email, password, turnstile_token?}` | `{access_token, refresh_token, token_type, role}` |
| `POST /api/auth/page/login` | `{page_username, page_password, turnstile_token?}` | `{access_token, refresh_token, token_type}` |
| `POST /api/auth/refresh` | `{refresh_token}` | new pair |
| `POST /api/auth/logout` | `{refresh_token}` | `null` |

See [security.md](security.md) for how tokens are stored and refreshed.
