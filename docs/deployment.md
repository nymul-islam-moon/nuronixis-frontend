# Deployment

How the frontend is built and served. AI agents never run state-changing Docker commands; the commands below are for
the person operating the server.

## 1. Build

- `npm run build` (Vite 5) writes `dist/`. React, React Router and TanStack Query go into a `vendor` chunk; every
  screen is its own lazy chunk.
- `VITE_API_URL`, `VITE_APP_NAME` and `VITE_TURNSTILE_SITE_KEY` are baked in at build time. Changing them needs a new
  build.

## 2. Docker image (`Dockerfile`)

1. `node:24.22.3-alpine`: `npm install`, then `npm run build` with the three `VITE_*` build args.
2. `nginx:1.31.10-alpine` serves `/usr/share/nginx/html` with `nginx.conf`:
   - `try_files $uri $uri/ /index.html` so client-side routes work on refresh;
   - `/assets/` cached for 1 year (`immutable`, file names carry a hash);
   - other static files cached for 1 day.

## 3. Compose (`docker-compose.yml`)

- Service `frontend`, container `nuronixis-frontend`, port `3001:80`, console logs capped at 10 MB × 3.
- Build args: `VITE_API_URL=https://api.nuronixis.com`, `VITE_APP_NAME=Nuronixis`,
  `VITE_TURNSTILE_SITE_KEY=${TURNSTILE_SITE_KEY:-}` (from this folder's `.env`).
- Joins the **external** network `nuronixis-network`, created by the backend's compose file. In production the
  backend's nginx terminates TLS for `nuronixis.com` and proxies to `frontend:80`.

## 4. Release flow

1. Feature branch off `develop` → PR into `develop` (`checks` green) → merge.
2. Release PR `develop → production` (`checks` green) → merge. Both branches are protected, see [security.md](security.md#6-repository-protection-github-ruleset).
3. If the release depends on a backend change, release and deploy the backend first.

## 5. Updating the server

Run by the operator, in the frontend checkout on the server:

```bash
git fetch origin
git checkout production
git pull --ff-only origin production
docker compose up -d --build --force-recreate frontend
docker compose ps
curl -sI http://127.0.0.1:3001 | head -1
```

Browsers keep the old `index.html` until reload; hashed assets make the new code load on the next visit.
