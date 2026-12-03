import { BASE, authedFetch } from "./core";

/**
 * One GET for every server-side table (backend contract: app/core/list_query.py).
 *
 *   fetchList("/api/admin/pages", { offset: 0, limit: 20, q: "shop", status: "live" }, { kind: "admin", signal })
 *
 * Empty parameters are left out. `kind` picks the login: "admin" (also managers) or "page".
 * Returns { items, count, offset, limit, hasNext, meta } where `meta` is any other field the
 * endpoint put next to `items`. Throws UNAUTHORIZED on 401 so useAuthGuard can sign out.
 */
export async function fetchList(path, params = {}, { kind = "admin", signal } = {}) {
  const url = new URL(`${BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  const res = await authedFetch(url, { signal }, kind);
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  let body = null;
  try { body = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || !body?.success) {
    const first = Array.isArray(body?.detail) ? body.detail[0]?.msg : body?.detail;
    throw new Error(body?.message || first || "Failed to load the list.");
  }
  const { items, pagination, ...meta } = body.data || {};
  if (!Array.isArray(items) || !pagination) {
    throw new Error(`${path} did not return a paginated list.`);
  }
  return {
    items,
    count: pagination.count,
    offset: pagination.offset,
    limit: pagination.limit,
    hasNext: pagination.has_next,
    meta,
  };
}
