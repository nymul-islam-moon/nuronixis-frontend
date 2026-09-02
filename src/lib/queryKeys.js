/**
 * Centralized query key registry.
 *
 * Every useQuery call in the app must reference a key from here.
 * This means invalidateQueries, prefetch, and stale-time changes
 * only need to be made in one place.
 */

export const QK = {
  // ── Page-owner ──────────────────────────────────────────────────
  PAGE_ME:           ["page-me"],
  PAGE_PRODUCTS:     ["page-products"],
  PAGE_UPLOADS:      ["page-uploads"],
  PAGE_SUBSCRIPTION: ["page-subscription"],
  PAGE_PURCHASES:    ["page-purchases"],
  PAGE_ORDERS:       ["page-orders"],
  PAGE_BUSINESS:     ["page-business"],
  PAGE_COSTS:        ["page-costs"],

  // ── Admin ────────────────────────────────────────────────────────
  ADMIN_ME:          ["admin-me"],
  ADMIN_PAGES:       ["admin-pages"],
  ADMIN_PAGE:        (pageId) => ["admin-page", pageId],
  ADMIN_UPLOADS:     ["admin-uploads"],
  ADMIN_SUBSCRIPTIONS: ["admin-subscriptions"],
  ADMIN_LLM_STATS:   ["admin-llm-stats"],
  ADMIN_TTFV:        ["admin-ttfv"],
  ADMIN_ACTIVITY:    (params) => ["admin-activity", params],
  ADMIN_JOBS:        (pageId) => ["admin-jobs", pageId],
  ADMIN_COSTS:       (pageId) => ["admin-costs", pageId],
  ADMIN_FAILED:      (pageId) => ["admin-failed-products", pageId],
};
