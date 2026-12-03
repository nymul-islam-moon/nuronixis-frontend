# CLAUDE.md — frontend

## 🔴 CRITICAL: NEVER RUN DOCKER YOURSELF

**This is NON-NEGOTIABLE.**

### The Rule:
- ❌ **NEVER** run `docker compose up`, `docker compose down`, `docker build`, etc.
- ❌ **NEVER** start or stop containers
- ❌ **NEVER** restart services
- User runs Docker manually in a separate terminal
- Assistant only verifies status with `docker ps`, `curl`, or similar read-only commands

### Why:
- User has their own Docker setup running in another terminal
- Running containers yourself breaks the user's environment
- Can cause data loss or port conflicts
- User needs full control over Docker lifecycle

### What To Do Instead:

**If you need to check if backend is running:**
```bash
curl http://localhost:8000/docs  # Check if backend responds
curl http://localhost:3001       # Check if frontend responds
docker ps                         # List running containers (read-only)
```

**If backend/frontend is NOT running:**
- ✅ Tell the user: "Backend is not responding, please start it in your terminal"
- ✅ Wait for user to manually start
- ❌ DO NOT start it yourself

**After fixing code:**
- ✅ Say: "Ready to test - start your servers when ready"
- ✅ Tell user what to test
- ❌ DO NOT run anything

### Examples of What NOT To Do:
```bash
❌ docker compose up -d
❌ docker compose down
❌ docker compose restart
❌ docker ps -q | xargs docker stop
❌ Any docker command that modifies containers
```

### Examples of What IS OK:
```bash
✅ docker ps (read-only, lists containers)
✅ curl http://localhost:8000/docs (check if running)
✅ docker logs container_name (read-only logs)
```

---

## 🎨 Design Template — CHECK FIRST FOR ALL UI WORK

**Parent Design Reference:**
```
/Projects/Html/tailadmin-free-tailwind-dashboard-template-main/
```

### For ANY frontend task (fix, update, new component, design change):
1. **ALWAYS check the template first** for existing patterns
2. Extract exact Tailwind class names, structure, and component patterns
3. Apply to Nuronixis frontend
4. Match spacing, colors, typography, and component behavior

### Key template files:
- `index.html` — dashboard layout & overall structure
- `partials/header.html` — top navigation bar styling
- `partials/sidebar.html` — sidebar nav patterns
- `pages/` — modals, tables, forms, cards, progress bars

**Stack:** React 18 + Vite + Tailwind CSS v3 (NOT v4).
When copying template classes, translate any Tailwind v4-only utilities (`@utility`, `size-*` shorthand etc.) to their v3 equivalents.

## Git

Follow **git-flow**: feature branches off `develop`, merge back with `--no-ff`. Never push directly to `main`. Never commit to `main` or `develop` directly.

- **NEVER add Claude / Anthropic as author or co-author on any commit.**
  - No `Co-Authored-By: Claude ...` trailer, no `--author="Claude ..."`.
  - Every commit is authored solely by the user. Applies to feat / fix /
    chore / docs / refactor / test — no exceptions, no matter how many
    tools the assistant used to produce the change.
- **Single-line commit messages only.**
  - Use `git commit -m "type(scope): short summary"` with one line.
  - No HEREDOC bodies, no bullet lists, no multi-paragraph explanations.
  - Details belong in the PR description or the plan doc, not the commit.

## Lists and tables

Every table loads one page at a time from the server, and search and sort run there too: use `useServerTable` +
`DataTable` (`src/hooks/useServerTable.js`, `src/components/DataTable.jsx`) with `fetchList` (`src/api/list.js`). Never
load a whole list and slice, filter or sort it in the browser, and never ask for 200+ rows at once. Show skeleton rows
while the first page loads. `src/lib/serverSideLists.test.js` (in `npm test`) fails on the common ways of breaking this.

## Architecture

- All API calls go in `src/api.js`
- Pages live in `src/pages/`
- Shared components live in `src/components/`
- No business logic in components — keep them purely presentational where possible
