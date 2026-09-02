// Product normalization status (internal data-quality field, admin-only)
export const PRODUCT_STATUS_MAP = {
  live:     { label: "Live",       status: "success", animated: false },
  enriching: { label: "Processing", status: "warning", animated: true  },
  rejected: { label: "Rejected",   status: "error",   animated: false },
  draft:    { label: "Draft",      status: "default", animated: false },
};

// Product review_status — the real lifecycle visible to page owners and admin
export const PRODUCT_REVIEW_STATUS_MAP = {
  pending:    { label: "Pending",    status: "default", animated: false },
  submitted:  { label: "Submitted",  status: "info",    animated: true  },
  processing: { label: "Processing", status: "warning", animated: true  },
  enriching:  { label: "Processing", status: "warning", animated: true  },
  live:       { label: "Live",       status: "success", animated: false },
  rejected:   { label: "Rejected",   status: "error",   animated: false },
  failed:     { label: "Failed",     status: "error",   animated: false },
};

// Stock Status Badges
export const STOCK_STATUS_MAP = {
  out_of_stock: { label: "Out of Stock", status: "error", animated: false },
  low_stock: { label: "Low Stock", status: "warning", animated: false },
  in_stock: { label: "In Stock", status: "success", animated: false },
};

// Activity Log Result Status
export const ACTIVITY_RESULT_MAP = {
  success: { label: "Success", status: "success" },
  ok: { label: "OK", status: "success" },
  issued: { label: "Issued", status: "success" },
  fail: { label: "Fail", status: "error" },
  no_match: { label: "No Match", status: "error" },
  invalid: { label: "Invalid", status: "error" },
};

// Activity Log Kind Mapping
export const ACTIVITY_KIND_MAP = {
  inbound: "Inbound Message",
  order: "Order",
  customer_match: "Customer Match",
  product_query: "Product Query",
  subscription: "Subscription",
  balance_check: "Balance Check",
};

// Page Status Badges
export const PAGE_STATUS_MAP = {
  active: { label: "Active", status: "success", animated: true },
  inactive: { label: "Inactive", status: "default", animated: false },
  suspended: { label: "Suspended", status: "error", animated: false },
  pending: { label: "Pending", status: "warning", animated: false },
};

// Subscription Status
export const SUBSCRIPTION_STATUS_MAP = {
  active: { label: "Active", status: "success", animated: true },
  inactive: { label: "Inactive", status: "default", animated: false },
  expired: { label: "Expired", status: "error", animated: false },
  pending: { label: "Pending", status: "warning", animated: true },
};

// Tier Color Mapping (for Adaptive Pipeline)
export const TIER_COLORS = {
  tier_1: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  tier_2: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  tier_3: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  tier_4: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
};

// Classification Status
export const CLASSIFICATION_STATUS_MAP = {
  product_search: { label: "Product Search", status: "info" },
  order_intent: { label: "Order Intent", status: "success" },
  other: { label: "Other", status: "default" },
};
