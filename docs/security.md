# Security

How the frontend signs users in, keeps their session and protects data. Server-side rules (roles, scoping, rate
limits) are in the backend's
[`docs/security.md`](https://github.com/nymul-islam-moon/nuronixis-backend/blob/develop/docs/security.md); the browser
is never the place that enforces access.

## 1. Sign-in

- Staff (super admin, manager): `/console/sign-in` → `POST /api/auth/admin/login`. The response's `role` is saved as
  `admin_role` and only chooses which screens to show; the backend checks the role on every request.
- Page owners: `/shop/sign-in` → `POST /api/auth/page/login`.
- Both forms send a Cloudflare Turnstile token when `VITE_TURNSTILE_SITE_KEY` is set (`components/Turnstile.jsx`); the
  widget is reset after every attempt.

## 2. Token storage and refresh

| Key (`localStorage`) | Holds |
|---|---|
| `admin_token`, `admin_refresh_token` | Staff access and refresh JWT |
| `admin_role`, `admin_name`, `admin_email` | Display data and the screen choice |
| `page_token`, `page_refresh_token` | Page owner access and refresh JWT |
| `page_username`, `page_name`, `page_business_complete` | Display data and the business-info gate |

- `authedFetch` (`src/api/core.js`) adds `Authorization: Bearer <access token>`. On 401 it runs one shared refresh per
  tab (`_refreshOnce`), serialised across tabs with `navigator.locks`, because the backend rotates refresh tokens and
  a second refresh with the same token is refused. If refreshing fails, that kind's tokens are removed.
- `useAuthGuard` / `usePageAuthGuard` clear tokens and send the user to sign in when a query fails with
  `UNAUTHORIZED`. `PageAuthLayout` checks the page token with `GET /api/page/me` on entry to `/shop`.
- If both an admin and a page token exist at start, the page token is cleared (`App.jsx`).
- Tokens live in `localStorage`, so any script running on the page could read them. Keep third-party scripts out,
  never render untrusted HTML without sanitising it (below), and never log tokens.

## 3. Live streams

`EventSource` cannot send headers. The app first trades the bearer token for a one-time, 60-second stream ticket
(`POST …/stream-ticket`) and opens `…/stream?ticket=…`, so the access token stays out of URLs and proxy logs. Job
streams fall back to the legacy `?token=` only if the ticket call fails (`_jobStreamUrl` in `src/api/core.js`).

## 4. Rendering untrusted content

- The only raw HTML the app renders is the legal pages (edited in TipTap): `components/LegalPage.jsx` and
  `pages/AdminPanel/AdminLegalPages.jsx`, both through `sanitizeLegalHtml` (DOMPurify, `utils/legalHtml.js`). Never
  use `dangerouslySetInnerHTML` without it.
- Everything else, including customer messages in the inbox, is rendered as React text (escaped).

## 5. Secrets and configuration

- Only public values are built into the bundle: `VITE_API_URL`, `VITE_APP_NAME`, `VITE_TURNSTILE_SITE_KEY` (a site key
  is public by design). Any `VITE_*` value is readable by every visitor, so never put a secret there.
- The Meta review guide (`/meta-review`) gets its demo sign-ins from the backend at run time; they are not in the bundle.
- `.env` files are never committed or edited by agents.

## 6. Repository protection (GitHub ruleset)

Set in GitHub → Settings → Rules → Rulesets, not in code. Ruleset name: **Protect develop and production**, active.

- Targets: `develop` and `production`.
- Blocks deletion and force pushes.
- Requires a pull request before merging: 0 required approvals, conversations resolved, merge commits only.
- Requires these status checks from GitHub Actions to pass: `checks`.
- Direct pushes to `develop` are refused. Checked on 2026-12-04 with an empty test commit, which was rejected.
