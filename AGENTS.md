# AGENTS.md — nuronixis-frontend

Instructions for any AI agent working in this repository. Project knowledge lives in [`docs/`](docs/); this file
only says how to use it and which rules are never broken.

## Before you change anything

1. Read [`docs/architecture.md`](docs/architecture.md) before any significant change.
2. Read the docs for the area you touch: [`design-system.md`](docs/design-system.md) for any UI work,
   [`api-usage.md`](docs/api-usage.md) and [`api.md`](docs/api.md) for data, [`security.md`](docs/security.md),
   [`testing.md`](docs/testing.md), [`deployment.md`](docs/deployment.md), [`observability.md`](docs/observability.md).
3. Check [`docs/known-issues.md`](docs/known-issues.md) and [`docs/plans/`](docs/plans/README.md). Only plans with
   status **Accepted** are approved for implementation.
4. Follow the conventions you find in the code and in `docs/`. Never invent behaviour the code does not have.

## While you work

- Update the affected docs **in the same PR** as the code (new or changed API call → `api-usage.md`, screen or route
  change → `architecture.md`, shared component or style change → `design-system.md`, login or token change →
  `security.md`, test or CI change → `testing.md`, build or Docker change → `deployment.md`). Do not touch unrelated
  docs.
- Record significant technical decisions in [`docs/decisions.md`](docs/decisions.md).
- Remove an entry from `known-issues.md` only after verifying the fix.
- Never put secrets, tokens or customer data into code, docs or commits.
- The backend lives in `nymul-islam-moon/nuronixis-backend`; its `docs/api.md` is the source of truth for endpoints.
  If a screen needs a backend change, the backend ships first.

## Hard rules

- **Never run Docker** that changes state (`docker compose up/down/restart/build`, starting or stopping
  containers). Read-only checks are fine: `docker ps`, `docker logs <name>`, `curl http://localhost:3001`. If the
  app is not running, ask the user to start it.
- **Never touch `.env`** files beyond reading them.
- **Git**: git-flow. Branch `feature/*` (or `bugfix/*`) off `develop`; PRs target `develop`; `production` is released
  only through a `develop → production` PR. Never commit to `develop` or `production` directly, never force-push.
- **Protected branches**: `develop` and `production` have a GitHub ruleset. Direct pushes are refused; changes go through a PR with the `checks` check passing. Never try to bypass it.
- **Commits**: one line, `type(scope): summary`. No body. No Claude/Anthropic author or `Co-Authored-By` trailer.
- **UI work**: follow [`docs/design-system.md`](docs/design-system.md). The visual reference is the TailAdmin free
  Tailwind dashboard template (local path `/Projects/Html/tailadmin-free-tailwind-dashboard-template-main/`); check it
  first for any new component and translate Tailwind v4-only utilities to v3.
- **Architecture**: all API calls live in `src/api/`; screens in `src/pages/`; shared components in
  `src/components/`; data and screen logic in `src/hooks/`. Components stay presentational where possible.
- **Tables**: every table loads one page at a time from the server with `useServerTable` + `DataTable` +
  `fetchList`. Never load a whole list and slice, filter or sort it in the browser; never ask for 200+ rows. Show
  skeleton rows while the first page loads. `src/lib/serverSideLists.test.js` enforces it.
