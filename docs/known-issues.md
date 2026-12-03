# Known issues

Confirmed, unresolved problems in the frontend, found by reading the code on 2026-12-03. Remove an entry only in the
PR that fixes it, after checking the fix.

Severity: **High** (security or data risk), **Medium** (wrong behaviour), **Low** (cleanup, stale text).

## Confirmed

### F1. CI does not run `npm test` — Medium
- Where: `.github/workflows/ci.yml` runs `npm run lint` and `npm run build` only.
- Impact: `src/lib/serverSideLists.test.js` (the server-side table guard) and `serverTable.test.js` only run when
  someone runs `npm test` locally, so a PR can break the table rules with green CI.

### F2. Staff are sent to the shop sign-in when their session ends — Low
- Where: `src/hooks/useAuthGuard.js` `useAuthGuard` navigates to `/shop/sign-in` on `UNAUTHORIZED` for every screen,
  including console screens, and removes `admin_token` but leaves `admin_refresh_token` and `admin_role`.
- Impact: a super admin or manager whose session expired lands on the shop owner's sign-in page instead of
  `/console/sign-in`.

### F3. Query keys are not all in the registry — Low
- Where: `src/lib/queryKeys.js` says every `useQuery` must use a key from `QK`, but about 29 calls use inline keys
  (for example `["inbox"]` in `useInbox.js`, `["schedulers"]` in `useSchedulers.js`).
- Impact: invalidating or renaming a key can miss callers.

### F4. Comment points to a removed backend document — Low
- Where: first line of `src/lib/serverSideLists.test.js` refers to `docs/plan/server-side-lists.md` in the backend,
  which was replaced by the backend's `docs/architecture.md` and `docs/api.md`.

### F5. Shop owners cannot download their own invoices — Low
- Where: the backend serves `GET /api/page/purchases/{purchase_id}/invoice.pdf` and `GET /api/page/purchases`, but no
  screen calls them (see [api-usage.md](api-usage.md)); only the super admin's invoice download is wired.
- Impact: a feature that exists on the server is not reachable from the shop panel. Confirm whether it is wanted.

## Unverified concerns

- `package-lock.json` is in `.gitignore`, so builds resolve transitive dependencies fresh each time (direct
  dependencies are pinned in `package.json`; the Dockerfile uses `npm install`). Two builds of the same commit can
  differ.
- Tokens are kept in `localStorage` (readable by any script on the page). Acceptable while the app loads no
  third-party scripts and sanitises HTML; revisit if that changes.
