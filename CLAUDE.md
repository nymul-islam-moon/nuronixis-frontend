# CLAUDE.md — frontend

## 🎨 Design Template — CHECK FIRST FOR ALL UI WORK

**Parent Design Reference:**
```
/Projects/Html/tailadmin-free-tailwind-dashboard-template-main/
```

### For ANY frontend task (fix, update, new component, design change):
1. **ALWAYS check the template first** for existing patterns
2. Extract exact Tailwind class names, structure, and component patterns
3. Apply to CueBeeTest frontend
4. Match spacing, colors, typography, and component behavior

### Key template files:
- `index.html` — dashboard layout & overall structure
- `partials/header.html` — top navigation bar styling
- `partials/sidebar.html` — sidebar nav patterns
- `pages/` — modals, tables, forms, cards, progress bars

**Stack:** React 18 + Vite + Tailwind CSS v3 (NOT v4).
When copying template classes, translate any Tailwind v4-only utilities (`@utility`, `size-*` shorthand etc.) to their v3 equivalents.

## Git

Follow **git-flow**: feature branches off `develop`, merge back with `--no-ff`. Never push directly to `main`.

## Architecture

- All API calls go in `src/api.js`
- Pages live in `src/pages/`
- Shared components live in `src/components/`
- No business logic in components — keep them purely presentational where possible
