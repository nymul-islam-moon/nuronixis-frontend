# Testing

## 1. Commands

| Command | What it runs | In CI |
|---|---|---|
| `npm test` | `node --test` on `src/lib/*.test.js` (17 tests on 2026-12-03) | Yes |
| `npm run lint` | ESLint 9 flat config (`eslint.config.js`); errors fail, style issues are warnings | Yes |
| `npm run build` / `npx vite build` | Production build into `dist/` | Yes |

ESLint is not an app dependency. CI installs it with:

```bash
npm install --no-save --no-audit --no-fund eslint@9.39.5 @eslint/js@9.39.5 eslint-plugin-react@7.37.5 eslint-plugin-react-hooks@7.1.1 globals@17.14.0
```

Run the same before `npm run lint` locally.

## 2. CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `develop` / `production`, on Node 24.22.3:
`npm install`, the ESLint install above, `npm run lint`, `npm test`, `npm run build`, all in one job named `checks`
(the branch ruleset on `develop` and `production` requires that check by name, so keep the job name). A PR must be green
before merge.

## 3. Tests that exist

| File | Checks |
|---|---|
| `src/lib/serverTable.test.js` | Table state ↔ URL ↔ request rules in `src/lib/serverTable.js` (paging, defaults, sort, filters, limits) |
| `src/lib/serverSideLists.test.js` | Guard rail: fails when any file in `src/` requests 200+ rows, slices a list by page or offset in the browser, defines a `PER_PAGE` constant, or uses the old `skip` parameter. Real exceptions go in its `ALLOWED` map with a reason |

Tests use only Node's built-in `node:test` and `node:assert`; there is no browser or component test framework.

## 4. Conventions

- Put logic that needs a test in `src/lib/` as plain functions (no React), next to a `*.test.js` file.
- A new table must pass `serverSideLists.test.js`; do not add to `ALLOWED` without a real reason.
- Before a PR: `npm test`, `npm run lint` (0 errors), `npx vite build`.
- UI changes are checked by hand in the browser at desktop and phone widths, in light and dark mode, against the
  backend (`npm run dev`, backend on `http://localhost:8000`).
