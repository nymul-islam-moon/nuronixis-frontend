# Design system

The look and the reusable building blocks of the panels and the public site. Use these before writing new markup.

## 1. Foundations

| Item | Value | Where |
|---|---|---|
| Reference template | TailAdmin free Tailwind dashboard (local copy `/Projects/Html/tailadmin-free-tailwind-dashboard-template-main/`: `index.html`, `partials/header.html`, `partials/sidebar.html`, `pages/`). Check it first for any new component; translate Tailwind v4-only utilities (`size-*`, `@utility`) to v3 | — |
| CSS framework | Tailwind CSS **3.4** with `@tailwindcss/typography`; `darkMode: "class"` | `tailwind.config.js` |
| Font | Outfit (Latin), Hind Siliguri (Bangla) from Google Fonts | `index.html`, `tailwind.config.js` |
| Brand colour | `brand-25 … brand-950`, main `brand-500` `#465fff` | `tailwind.config.js` |
| Neutrals | Tailwind `slate` / `gray`; page background `bg-gray-50` / `dark:bg-gray-900` | `src/index.css` |
| Status colours | emerald = success, amber = warning, rose = error, blue = info, slate = default | `components/Badge.jsx`, `lib/uiClasses.js` `msgClass` |
| Radius | cards `rounded-2xl` / `rounded-3xl`, controls `rounded-2xl`, pills `rounded-full` | `lib/uiClasses.js`, `components/DataTable.jsx` |
| Dark mode | Every colour class has a `dark:` partner. The choice is saved per panel (`dark_mode_admin`, `dark_mode_page`, `dark_mode_public`) | `context/DarkModeContext.jsx`, `components/ThemeToggle.jsx` |

The public site uses its own "Messenger ink" style: CSS variables and `.nx-*` classes (`.nx`, `.nx-card`, `.nx-btn`,
`.nx-tag`, `.nx-prose` for legal text) in `src/index.css`, with the same dark-mode switch.

## 2. Layout

- `components/Layout.jsx`: full-height flex shell — `Sidebar` + a scrolling column with `Header` and
  `<main className="flex-1 p-4 md:p-6 2xl:p-10">` around `max-w-screen-2xl` content. Every signed-in screen renders
  inside it.
- `components/Sidebar.jsx` / `SidebarParts.jsx`: navigation for the console (super admin or manager items by role) and
  the shop; collapses to an icon rail on desktop and slides in on mobile. Menu items use `.menu-item`,
  `.menu-item-active`, `.menu-item-inactive` from `src/index.css`.
- `components/Header.jsx`: sidebar toggle, notifications bell (`components/notifications/BellList.jsx`), dark-mode
  switch and account menu.
- `components/SiteShell.jsx`: header and footer for the public text pages; `components/MobileTabs.jsx` is the public
  site's bottom tab bar on phones.
- Phones and tablets (below `lg`): `hooks/useMobileTables.js` (called in `Layout`) turns every `<table>` into stacked
  cards (`.m-cards`, header text copied to `data-label`) and shows 30 rows before "Show more".

## 3. Components

| Component | Use it for | Notes |
|---|---|---|
| `DataTable` | Every list of records | Takes `table` from `useServerTable`, `columns` (`key`, `header`, `render`, `sort`, `firstOrder`, `className`), `title`, `toolbar`, `empty`, `onRowClick`, `rowKey`, `renderRow` (several `<tr>` per item). Shows search, sortable headers (`aria-sort`), skeleton rows on first load, an error with Retry, `EmptyState`, and `Pagination` |
| `Pagination` | Table footer | "Showing a–b of N", rows per page 10 / 20 / 50 / 100 (`PAGE_SIZES` in `lib/serverTable.js`), Previous / Next. `hasNext`/`hasPrev` mode when the total is unknown |
| `FilterSelect` | A filter dropdown in a table toolbar | `label`, `value`, `onChange`, `options` |
| `Skeleton` (`SkeletonBar`, `SkeletonText`, `SkeletonRow`, `SkeletonRows`) | Loading placeholders | Required while a table's first page loads |
| `EmptyState` | Empty lists | `icon`, `title`, `body`, optional action link or button |
| `Modal`, `ModalHeader`, `ModalFooter`, `ConfirmModal` | Dialogs and confirmations (never `window.confirm`) | Sizes `sm` … `2xl`; keep open while `loading`, show `error` inside |
| `ViewModal` | Read-only details | `title`, `subtitle`, `fields` |
| `Badge`, `StatusBadge` | Statuses | `status`: success / warning / error / info / default; `animated` dot for in-progress. Maps in `constants/statusMaps.js` |
| `Toggle` | On/off switches | `checked`, `onChange`, `disabled`, `label`, `tone` |
| `KebabMenu` | Row actions (⋮) | `items` |
| `Tabs` | Tabs within a screen | `items`, `value`, `onChange` |
| `ErrorAlert`, `SuccessAlert`, `InfoAlert` | Inline messages | `components/Alert.jsx` |
| `PagePicker`, `ManagerPicker` | Choosing a Page or manager | Ask the server for matches as you type; never load every Page |
| `Turnstile` | Human check on sign-in | Reset after every attempt (tokens are single-use) |
| `PageAvatar`, `BrandLogo`, `ProductCode`, `PasswordToggle`, `GeneratedPasswordModal`, `VariantsEditor`, `CatalogPage` | Specific shared pieces | See each file's header comment |

Shared class strings: `lib/uiClasses.js` (`card`, `msgClass`). Put a class string there when more than one screen
needs it.

## 4. Patterns

- **Tables**: `useServerTable` + `DataTable` + `fetchList` (see [architecture.md](architecture.md#4-data-flow)). Never
  load a whole list and slice, filter or sort it in the browser; never request 200+ rows. A table inside a tab or modal
  uses `urlSync: false`.
- **Forms**: controlled inputs; disable the submit button while saving; show the server's `message` on failure with
  `ErrorAlert`; validate in the browser only what the user can fix before sending.
- **Destructive actions**: `ConfirmModal`, naming what will be removed.
- **Live status**: animated badge dot or progress bar (`components/ApprovalProgressBar.jsx`) while work runs.
- **Copy**: short, plain English sentences in panels; the public site has Bangla and English (`src/i18n/`).
- **Accessibility**: buttons are `<button type="button">`, sortable headers set `aria-sort`, loading regions set
  `aria-busy`, spinners have `role="status"`.
