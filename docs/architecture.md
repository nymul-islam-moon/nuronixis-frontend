# Architecture

How the frontend is organised and how a screen gets its data. Paths are relative to the repo root.

## 1. What the app is

One React single-page app (`src/main.jsx` → `src/App.jsx`) with four areas:

| Area | Addresses | Who | Backend prefix |
|---|---|---|---|
| Public site | `/`, `/privacy-policy`, `/terms-of-service`, `/data-deletion`, `/meta-review` | Anyone | `/api/site/*`, `/api/meta/data-deletion-status` |
| Console | `/console/*` (sign-in `/console/sign-in`) | Super admin and managers | `/api/admin/*`, `/api/manager/*`, `/api/ops/*` |
| Shop | `/shop/*` (sign-in `/shop/sign-in`) | Page (shop) owners | `/api/page/*` |
| Old addresses | `OLD_ROUTES` in `src/routes.js` | Bookmarks and sent links | Redirect to the new address, keeping `:pageId` and the query string |

Every screen is lazy-loaded (`lazy(() => import(...))` in `App.jsx`), so a visitor downloads only the code of the
screens they open. `vite.config.js` puts React, React Router and TanStack Query in a separate `vendor` chunk.

## 2. Providers and routing (`src/App.jsx`, `src/main.jsx`)

```
QueryClientProvider (lib/queryClient.js)
└─ BrowserRouter
   └─ ApprovalJobProvider (context/ApprovalJobContext.jsx)   product-approval jobs and their SSE progress
      └─ DarkModeProvider (context/DarkModeContext.jsx)       dark mode saved per panel (admin / page / public)
         └─ Suspense → Routes
```

- **Console routes** go through `Staff({admin, manager})`: no `admin_token` → `/console/sign-in`; otherwise the role
  stored at login (`localStorage.admin_role`) picks the super admin's or the manager's screen for the same address.
  Screens only for the super admin show "Not available for your account" to a manager.
- **Shop routes** sit inside `PageAuthLayout` (calls `GET /api/page/me` once; on failure clears the page tokens and
  goes to `/shop/sign-in`) and, except setup and Facebook connect, `PageBusinessLayout` (business info must be complete,
  else `/shop/setup`).
- `App` installs global `window.onerror` and `unhandledrejection` handlers that report to the backend log
  (see [observability.md](observability.md)), and clears the page token if both an admin and a page token exist.

## 3. Folders and responsibilities

| Folder | Holds | Rule |
|---|---|---|
| `src/api/` | Every HTTP call. `core.js` (fetch helpers, token refresh, SSE), `admin.js`, `manager.js`, `page.js`, `public.js`, `notifications.js`, `list.js` (`fetchList`), re-exported by `index.js` | Screens import from `src/api`, never call `fetch` themselves |
| `src/hooks/` | Data and screen logic: queries, mutations, polling, form state (`useServerTable`, `useAiApi`, `useInbox`, `useProductReview`, `useSchedulers`, ...) | A screen's logic lives in its hook |
| `src/pages/` | Screens. `AdminPanel/`, `ManagerPanel/`, `PagePanel/`, `Notifications/`, public pages. Big screens split into a folder of parts (`AiApi/`, `SystemMonitor/`, `PageDetails/`, ...) | Mostly presentational; render what hooks return |
| `src/components/` | Shared UI: `DataTable`, `Pagination`, `FilterSelect`, `Skeleton`, `Modal`, `Badge`, `Toggle`, `KebabMenu`, `Tabs`, `Sidebar`, `Header`, `Layout`, ... | See [design-system.md](design-system.md) |
| `src/lib/` | Pure helpers with tests: `serverTable.js` (table state ↔ URL ↔ request), `queryKeys.js`, `queryClient.js`, `uiClasses.js`, `apiHelpers.js` | No React in `serverTable.js` |
| `src/context/` | `DarkModeContext`, `ApprovalJobContext` | |
| `src/i18n/` | Public-site language (`siteLang.js`: Bangla or English, remembered; Bangladesh visitors default to Bangla) and home-page texts | Panels are English |
| `src/constants/`, `src/utils/` | Status → badge maps, legal defaults, download/copy helpers, variant helpers | |

## 4. Data flow

```
Screen (pages/…)  →  hook (hooks/use….js)  →  TanStack Query  →  api function (src/api/…)  →  authedFetch  →  backend
                                                                                           ←  ApiResponse {success, message, data}
```

- **Server state** is held by TanStack Query. Defaults (`src/lib/queryClient.js`): 30 s stale time, 5 min cache,
  refetch on window focus, one retry unless the error is `UNAUTHORIZED`. Keys for shared data are in
  `src/lib/queryKeys.js` (`QK`).
- **Tables** use `useServerTable` (`src/hooks/useServerTable.js`): page, size, search, sort and filters live in the URL
  (`?page=2&size=50&q=…&sort=…&order=…`; `urlSync: false` for tables inside tabs or modals, `urlPrefix` for two tables
  on one screen); search waits 300 ms; the previous page stays visible while the next loads; the next page is
  prefetched. The hook calls a fetcher, normally `fetchList(path, params)`, which sends
  `?offset&limit&q&sort&order&<filters>` and reads `data.items` + `data.pagination`. `DataTable` renders it.
- **Local UI state** (open modal, draft text) stays in components or hooks with `useState`.
- **Live data**: notifications and product-approval progress use SSE with a one-time stream ticket and fall back to
  polling; other screens poll with `refetchInterval` (inbox every 3 s, notifications every 30 s as a fallback, AI
  errors every 30 s, subscription every 60 s).

Example — Console → AI API (`/console/ai-api`):
`pages/AdminPanel/AiApi.jsx` → `hooks/useAiApi.js` (two `useServerTable` instances, `urlSync: false`) →
`fetchList("/api/admin/ai-api")` and `fetchList("/api/admin/ai-api/errors")` → backend
`admin/routers/admin_ai_api.py` → `ai_credential_service.list_keys_page` / `ai_health_service.list_errors_page` →
repositories → Postgres. Rows render in `AiApi/KeysTable.jsx` (`renderRow` → `KeyRow`) and `AiApi/ErrorsPanel.jsx`.

## 5. Authentication flow

1. Sign-in screens (`pages/AdminPanel/Login.jsx`, `pages/PagePanel/PageLogin.jsx`) use `hooks/useLogin.js` with an
   optional Turnstile token (`components/Turnstile.jsx`).
2. Tokens are stored in `localStorage`: `admin_token` / `admin_refresh_token` (+ `admin_role`, `admin_name`,
   `admin_email`) for staff, `page_token` / `page_refresh_token` (+ `page_username`, `page_name`,
   `page_business_complete`) for shop owners.
3. Every call goes through `authedFetch`: on 401 it refreshes once (`POST /api/auth/refresh`, shared by all requests in
   the tab and serialised across tabs with the Web Locks API), then retries. If the refresh fails, both tokens of that
   kind are removed.
4. A query that still fails with `UNAUTHORIZED` triggers `useAuthGuard` / `usePageAuthGuard`, which clear tokens and go
   to the sign-in page.

Details: [security.md](security.md).

## 6. Main screens

| Address | Screen | Main hook / API |
|---|---|---|
| `/console` | `pages/Dashboard.jsx` (super admin overview, `AdminPanel/OverviewCards.jsx`) | `fetchOverview`, `fetchList` |
| `/console/pages`, `/console/pages/:pageId` | `AdminPanel/Pages.jsx`, `PageDetails.jsx` (manager: `ManagerPanel/ManagerPages.jsx`, `ManagerPageDetails.jsx`) | `fetchList("/api/admin/pages")`, `usePageDetails` |
| `/console/plans` | `AdminPanel/BundlePacks.jsx` (manager: `ManagerPackages.jsx`) | `bundlePackApi` |
| `/console/reviews` | `AdminPanel/AdminProductUploadReview.jsx` | `useProductReview` |
| `/console/products` | `AdminPanel/AdminProductsList.jsx` | `fetchList("/api/admin/pages/{pageId}/products")` |
| `/console/ai-api` | `AdminPanel/AiApi.jsx` | `useAiApi` |
| `/console/system` | `AdminPanel/SystemMonitor/` (tabs: overview, workers, logs, errors, storage, tokens, schedulers, server) | `/api/ops/*`, `/api/admin/ops/*`, `useSchedulers` |
| `/console/requests`, `/console/team` | Manager requests, managers | `/api/admin/manager-requests`, `/api/admin/managers` |
| `/console/notifications`, `/shop/notifications` | `pages/Notifications.jsx` | `useNotificationsPage` |
| `/shop` | `pages/Dashboard.jsx` with `PagePanel/ShopSummary.jsx` | `usePageMe`, `useSubscription`, `useShopDashboard` |
| `/shop/products`, `/shop/products/upload` | `PagePanel/PageProducts.jsx`, `ProductManagement.jsx` | `usePageProductsScreen`, `useProductManagement` |
| `/shop/orders` | `PagePanel/PageOrders.jsx` + `OrderSheetBar.jsx` | `fetchList("/api/page/orders")`, `useOrderSheet` |
| `/shop/messages`, `/shop/waiting` | `PagePanel/Messages.jsx`, `WaitingCustomers.jsx` | `useInbox`, `useWaitingAlerts` |
| `/shop/plan` | `PagePanel/PageSubscription.jsx` | `fetchMySubscription`, `fetchAvailableBundlePacks`, `fetchMySubscriptionHistory` |
| `/shop/setup`, `/shop/business` | `PagePanel/BusinessProfileForm.jsx` | `useBusinessProfileForm` |
| `/shop/connect/facebook` | `PagePanel/MetaSelectPage.jsx` | Meta OAuth selection endpoints |

Every endpoint each screen calls is listed in [api-usage.md](api-usage.md).

## 7. Integration with the backend

- Contract: the backend's `ApiResponse` envelope and list contract ([api.md](api.md)). Endpoint reference:
  [`nuronixis-backend/docs/api.md`](https://github.com/nymul-islam-moon/nuronixis-backend/blob/develop/docs/api.md).
- Shared concepts: a **Page** is one shop; **review status** of products (`pending → submitted → processing → live`);
  **subscription state** (`active`, `halted`, `grace`); **order status** (awaiting review, payment correction,
  preorder, confirmed, cancelled). Badge labels for these live in `src/constants/statusMaps.js`.
- Deploy order: when a response shape changes, the backend is released first (the screen breaks without it).
