# Decisions

Important technical decisions that shape the frontend. Dates are given only where known; older decisions are taken
from the code and its comments. Add new entries (newest first) in the same PR as the change. Format:

```
## D<n>. <title>
- Status: Accepted | Superseded by D<m>
- Date: YYYY-MM-DD or "not recorded"
- Context / Decision / Consequences / Source
```

---

## D12. Protected branches are enforced by a GitHub ruleset
- Status: Accepted · Date: 2026-12-04
- Context: nothing stopped a direct push to `develop` or `production`, or a merge without CI.
- Decision: a ruleset on both branches requires a pull request and the `checks` check, and blocks deletion and force pushes ([security.md](security.md#6-repository-protection-github-ruleset)).
- Consequences: every change goes through a PR with green CI. The rules live in GitHub settings, not in the code.

## D11. Tests run in CI
- Status: Accepted · Date: 2026-12-04
- Context: `npm test` contains the guard test for server-side tables, but CI did not run it.
- Decision: `npm test` is a step in the `checks` job (PR #621), next to lint and build.
- Consequences: a PR that breaks the table rules fails CI. Keep the job name `checks`; the branch ruleset requires it.
- Source: `.github/workflows/ci.yml`.

## D10. Staff share one console address space
- Status: Accepted · Date: not recorded
- Decision: super admin and managers use the same `/console/*` addresses; the role returned at login picks the screen
  (`Staff` in `src/App.jsx`). Shop owners use `/shop/*`. Every older address redirects (`OLD_ROUTES` in `src/routes.js`).
- Consequences: links and notifications work for both roles; adding a route means adding the redirect for any old one.

## D9. Every table is server-side
- Status: Accepted · Date: not recorded
- Decision: `useServerTable` + `DataTable` + `fetchList`; state in the URL; page sizes 10/20/50/100; skeleton rows on
  first load. Matches the backend's list contract.
- Consequences: `src/lib/serverSideLists.test.js` fails on browser-side paging or large fetches.

## D8. Live updates over SSE with one-time tickets
- Status: Accepted · Date: not recorded
- Context: `EventSource` cannot send headers; tokens in URLs end up in proxy logs.
- Decision: trade the bearer token for a 60-second, single-use ticket before opening a stream; poll as a fallback.
- Source: `src/api/core.js` (`_jobStreamUrl`, `_streamJobProgress`), `src/api/notifications.js`.

## D7. One shared token refresh across requests and tabs
- Status: Accepted · Date: not recorded
- Context: the backend rotates refresh tokens; parallel 401s each refreshing with the same token logged users out.
- Decision: a single in-flight refresh per tab and the Web Locks API across tabs (`_refreshOnce` in `src/api/core.js`).

## D6. Only warnings and errors are sent to the backend log
- Status: Accepted · Date: not recorded
- Context: sending every API call doubled request volume.
- Decision: `logInfo` stays in the console; `logWarn` / `logError` are relayed (`src/logger.js`).

## D5. Server state lives in TanStack Query
- Status: Accepted · Date: not recorded
- Decision: queries and mutations through TanStack Query with shared keys (`src/lib/queryKeys.js`) and defaults in
  `src/lib/queryClient.js`; no global store library.

## D4. Every screen is lazy-loaded; libraries in a vendor chunk
- Status: Accepted · Date: not recorded
- Decision: `lazy()` for every route in `App.jsx`; `manualChunks` puts React, React Router and TanStack Query in
  `vendor` (`vite.config.js`), so a release does not force returning visitors to download libraries again.

## D3. Tailwind CSS 3 with the TailAdmin look
- Status: Accepted · Date: not recorded
- Decision: Tailwind 3.4 (not v4), class-based dark mode, Outfit font, brand blue `#465fff`, TailAdmin free template as
  the reference. See [design-system.md](design-system.md).

## D2. All API calls live in `src/api/`
- Status: Accepted · Date: not recorded
- Decision: one function per endpoint in an area module, re-exported by `src/api/index.js`; screens and hooks never call
  `fetch` directly.

## D1. Plain JavaScript React SPA served by nginx
- Status: Accepted · Date: not recorded
- Decision: React 18 + Vite, JSX without TypeScript, built into static files and served by nginx in Docker; runtime
  configuration is baked in at build time (`VITE_*`).
