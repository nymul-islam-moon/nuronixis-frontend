# CLAUDE.md — frontend

## Design Template

**Always use this template as the design reference for all UI work:**

```
/Projects/Html/tailadmin-free-tailwind-dashboard-template-main/
```

When the user says "add design", "use the design", or similar — open the relevant HTML file from that template directory, extract the exact class names, structure, and component patterns, then apply them here.

Key template files:
- `index.html` — dashboard layout
- `partials/header.html` — top navigation bar
- `partials/sidebar.html` — sidebar nav
- `pages/` — individual page layouts (tables, forms, modals, cards)

**Stack:** React 18 + Vite + Tailwind CSS v3 (NOT v4).
When copying template classes, translate any Tailwind v4-only utilities (`@utility`, `size-*` shorthand etc.) to their v3 equivalents.

## Git

Follow **git-flow**: feature branches off `develop`, merge back with `--no-ff`. Never push directly to `main`.

## Architecture

- All API calls go in `src/api.js`
- Pages live in `src/pages/`
- Shared components live in `src/components/`
- No business logic in components — keep them purely presentational where possible
