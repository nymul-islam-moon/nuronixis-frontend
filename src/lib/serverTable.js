/**
 * Pure rules for server-side tables: what the URL means, which request to send.
 * No React here, so it can be tested with `npm test` and reused by any hook.
 *
 * Table state:  { page, pageSize, q, sort, order, filters }
 * URL:          ?page=2&size=50&q=shirt&sort=name&order=asc&<filter>=<value>
 * Request:      { offset, limit, q, sort, order, ...filters }   (see backend app/core/list_query.py)
 *
 * `defaults` = { pageSize, sort, order, filters: { status: "" } }. Set sort and order together
 * so the header can show which way the table is sorted. Values equal to a default are left
 * out of the URL, which keeps links short.
 */

export const PAGE_SIZES = [10, 20, 50, 100];   // the backend allows at most 100
export const DEFAULT_PAGE_SIZE = 10;
export const SEARCH_DELAY_MS = 300;

const ORDERS = ["asc", "desc"];
const MAX_SEARCH = 100;                    // same cap as the backend
const MAX_SORT = 40;

export const toOffset = (page, pageSize) => (Math.max(1, page) - 1) * pageSize;
export const totalPages = (count, pageSize) => Math.max(1, Math.ceil(count / pageSize));

function positiveInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

/** Table state from a URLSearchParams. Missing or invalid values fall back to the defaults. */
export function readTableState(params, defaults = {}, prefix = "") {
  const get = (key) => params.get(prefix + key);
  const size = positiveInt(get("size"), 0);
  const order = get("order");
  const filters = {};
  for (const [key, fallback] of Object.entries(defaults.filters || {})) {
    const value = get(key);
    filters[key] = value === null ? fallback : value;   // "" is a real choice ("All")
  }
  return {
    page: positiveInt(get("page"), 1),
    pageSize: PAGE_SIZES.includes(size) ? size : defaults.pageSize || DEFAULT_PAGE_SIZE,
    q: (get("q") || "").trim().slice(0, MAX_SEARCH),
    sort: (get("sort") || defaults.sort || "").slice(0, MAX_SORT),
    order: ORDERS.includes(order) ? order : defaults.order || "",
    filters,
  };
}

/** A copy of `base` with the table's state written into it. Other parameters are kept. */
export function writeTableState(base, state, defaults = {}, prefix = "") {
  const next = new URLSearchParams(base);
  const put = (key, value, fallback) => {
    const name = prefix + key;
    if (value === undefined || value === null || value === fallback) next.delete(name);
    else next.set(name, String(value));
  };
  const putText = (key, value, fallback) => put(key, value === "" ? fallback : value, fallback);

  put("page", state.page, 1);
  put("size", state.pageSize, defaults.pageSize || DEFAULT_PAGE_SIZE);
  putText("q", state.q, "");
  putText("sort", state.sort, defaults.sort || "");
  putText("order", state.order, defaults.order || "");
  for (const [key, fallback] of Object.entries(defaults.filters || {})) {
    put(key, state.filters?.[key], fallback);           // "" is kept when the default is not ""
  }
  return next;
}

/** The query parameters of the list request for this state. */
export function buildListParams(state) {
  return {
    offset: toOffset(state.page, state.pageSize),
    limit: state.pageSize,
    q: state.q,
    sort: state.sort,
    order: state.order,
    ...state.filters,
  };
}

/** Apply a change. Anything except moving between pages sends the table back to page 1. */
export function applyPatch(state, patch) {
  const next = { ...state, ...patch, filters: { ...state.filters, ...(patch.filters || {}) } };
  if (!("page" in patch)) next.page = 1;
  return next;
}

/** Clicking a column header: same column flips the direction, a new column starts at `firstOrder`. */
export function nextSort(state, key, firstOrder = "asc") {
  if (state.sort === key) return { sort: key, order: state.order === "asc" ? "desc" : "asc" };
  return { sort: key, order: firstOrder };
}

/** True when a search or a filter narrows the list (so "empty" means "no match", not "no data"). */
export function isNarrowed(state, defaults = {}) {
  if (state.q) return true;
  return Object.entries(defaults.filters || {}).some(([key, fallback]) => state.filters[key] !== fallback);
}
