# Nuronixis Frontend

React single-page app for Nuronixis. It serves the public website (home page, legal pages, Meta review guide) and three
signed-in panels that all talk to the backend API:

- **Console** (`/console`) for the super admin and for managers (same addresses; the role decides the screens).
- **Shop** (`/shop`) for Page owners: products, orders, messages, plan, business info.

- Backend: [`nymul-islam-moon/nuronixis-backend`](https://github.com/nymul-islam-moon/nuronixis-backend)
- Project docs: [`docs/`](docs/), start with [`docs/architecture.md`](docs/architecture.md)
- AI agents: read [`AGENTS.md`](AGENTS.md)

## Stack

React 18.3 · React Router 6 · TanStack Query 5 · Vite 5 · Tailwind CSS 3.4 (`darkMode: "class"`) · TipTap (rich-text
editor for legal pages) · DOMPurify. JavaScript (JSX), no TypeScript.

## Prerequisites

- Node.js (CI and the Docker image use Node 24.22.3) and npm.
- The backend API running (default `http://localhost:8000`).

## Configuration

Vite reads these at **build time** (`.env.example`):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend base URL (default `http://localhost:8000`) |
| `VITE_APP_NAME` | App name shown in the UI (default `Nuronixis`) |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key for the login pages; empty = no human check |

## Run locally

```bash
npm install
npm run dev          # http://localhost:3001 (vite.config.js)
```

## Checks

```bash
npm test             # node --test: src/lib/*.test.js
npm run lint         # needs the ESLint packages CI installs, see docs/testing.md
npx vite build       # or: npm run build → dist/
```

## Run with Docker

```bash
docker compose up -d --build     # nginx serving dist/ on port 3001; joins the external network nuronixis-network
```

The backend's compose file creates `nuronixis-network`; start the backend first. In production the backend's nginx
proxies `nuronixis.com` to this container. See [`docs/deployment.md`](docs/deployment.md).

## Layout

```
src/
  main.jsx, App.jsx   entry and routes (every screen is lazy-loaded)
  routes.js           address constants and redirects from old addresses
  api/                every API call (core.js helpers + admin/manager/page/public/notifications/list)
  hooks/              data and screen logic (useServerTable, useAiApi, useInbox, ...)
  components/         shared UI (DataTable, Pagination, Modal, Badge, Toggle, Sidebar, ...)
  pages/              screens: AdminPanel/, ManagerPanel/, PagePanel/, public pages
  context/            dark mode, product approval jobs
  lib/                pure helpers (serverTable, queryKeys, queryClient, uiClasses) and tests
  i18n/               public site language (Bangla / English)
  constants/, utils/  status maps, legal defaults, small helpers
```

## Contributing

git-flow: `feature/*` off `develop`, PR into `develop`, release with a `develop → production` PR. Single-line commit
messages. See [`AGENTS.md`](AGENTS.md).
