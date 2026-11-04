const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";
import { logInfo, logWarn, logError } from "./logger";

// Wrap fetch errors with helpful messages
async function safeFetch(url, options = {}) {
  try {
    const res = await fetch(url, options);
    return res;
  } catch (err) {
    if (err instanceof TypeError) {
      // Network error - backend is likely down
      if (err.message?.toLowerCase().includes("failed to fetch")) {
        throw new Error("Failed to connect to server. Make sure the backend is running.");
      }
    }
    throw err;
  }
}

function authHeaders() {
  const adminToken = localStorage.getItem("admin_token");
  const pageToken = localStorage.getItem("page_token");
  const token = adminToken || pageToken;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Central fetch wrapper — logs every request + response to Docker (via backend /api/log/frontend).
async function _apiFetch(label, url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  logInfo(`[API →] ${label}`, { method, url: String(url).replace(BASE, "") });
  const res = await fetch(url, options);
  let data;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok || data?.success === false) {
    logWarn(`[API ✗] ${label}`, { status: res.status, message: data?.message });
  } else {
    logInfo(`[API ✓] ${label}`, { status: res.status });
  }
  return { res, data };
}


// Public, unauthenticated pricing data for the marketing homepage. No auth
// header — this must work for a visitor who has never logged in.
export async function fetchPublicPlans() {
  const { res, data } = await _apiFetch("public plans", `${BASE}/api/public/bundle-packs`);
  if (!res.ok || !data?.success) throw new Error(data?.message || "Failed to load plans.");
  return data.data;
}

export async function adminLogin(email, password, turnstile_token = null) {
  const res = await safeFetch(`${BASE}/api/auth/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, turnstile_token }),
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Server error: ${res.status} ${res.statusText}`);
  }
  if (!res.ok || !data.success) throw new Error(data.message || "Login failed.");
  // Returns {access_token, refresh_token, token_type} since S2.M3.
  return data.data;
}

export async function fetchAdminMe() {
  const res = await adminFetch(`${BASE}/api/admin/me`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.data;
}

export async function fetchPage(pageId) {
  const res = await adminFetch(`${BASE}/api/admin/pages/${pageId}`);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load page.");
  return data.data;
}

export async function fetchPages() {
  const res = await authedFetch(`${BASE}/api/admin/pages`, {}, "admin");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load pages.");
  return data.data; // { items, pagination }
}

export async function registerPage(payload) {
  const res = await adminFetch(`${BASE}/api/admin/pages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to register page.");
  return data.data;
}

// N18 — unsubscribe the page from the webhook and erase its stored Meta credentials.
export async function disconnectPageMeta(pageId) {
  const res = await adminFetch(`${BASE}/api/admin/pages/${pageId}/meta/disconnect`, { method: "POST" });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to disconnect Meta.");
  return data.data;
}

// The admin's own entry in a page's bot off-list. Turning it off silences the bot for the page's customers;
// turning it on removes only the admin's entry (a manager's or the owner's stays).
export async function setPageBot(pageId, off) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/bot`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ off }),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || `Failed to change ${APP_NAME}.`);
  return data.data;
}

export async function deletePage(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete page.");
  return data.data;
}

// S3.M1 — bulk actions on pages. action: delete | enable_llm | disable_llm.
// Returns {action, succeeded_count, failed_count, succeeded, failed}.

// S3.M2 — bulk actions on products. action: delete | activate | deactivate.
// activate/deactivate map to stock=1 / stock=0 on the backend.
export async function bulkProductAction(action, productIds) {
  const res = await fetch(`${BASE}/api/admin/products/bulk`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ action, product_ids: productIds }),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Bulk action failed.");
  return data.data;
}

// S3.M4 / M5 — admin LLM cache stats.
// S3.M6 — TTFV metric.
export async function fetchAdminTtfv() {
  const res = await fetch(`${BASE}/api/admin/metrics/ttfv`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load TTFV.");
  return data.data;
}

export async function fetchPageTokenInfo(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/token-info`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to fetch token info.");
  return data.data;
}

// ─── SKU catalogs ─────────────────────────────────────────────────────────
// Three admin-managed pricing catalogs — see master plan section 11.

function makeCatalogClient(basePath, singularNoun) {
  return {
    list: async ({ offset = 0, limit = 20, search = "", onlyActive = false, forPageId = "" } = {}) => {
      const params = new URLSearchParams({ offset, limit });
      if (search) params.set("search", search);
      if (onlyActive) params.set("only_active", "true");
      if (forPageId) params.set("for_page_id", forPageId);
      const { res, data } = await _apiFetch(`LIST ${basePath}`, `${BASE}${basePath}?${params}`, { headers: authHeaders() });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      return data.data;
    },
    get: async (id) => {
      const { res, data } = await _apiFetch(`GET ${basePath}/${id}`, `${BASE}${basePath}/${id}`, { headers: authHeaders() });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      return data.data;
    },
    create: async (payload) => {
      const { res, data } = await _apiFetch(`CREATE ${singularNoun}`, `${BASE}${basePath}`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify(payload),
      });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      if (!res.ok || !data.success) throw new Error(data.message || `Failed to create ${singularNoun}.`);
      return data.data;
    },
    update: async (id, payload) => {
      const { res, data } = await _apiFetch(`UPDATE ${singularNoun} ${id}`, `${BASE}${basePath}/${id}`, {
        method: "PATCH", headers: authHeaders(), body: JSON.stringify(payload),
      });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      if (!res.ok || !data.success) throw new Error(data.message || `Failed to update ${singularNoun}.`);
      return data.data;
    },
    delete: async (id) => {
      const { res, data } = await _apiFetch(`DELETE ${singularNoun} ${id}`, `${BASE}${basePath}/${id}`, {
        method: "DELETE", headers: authHeaders(),
      });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      if (!res.ok || !data.success) throw new Error(data.message || `Failed to delete ${singularNoun}.`);
      return data.data;
    },
  };
}

export const bundlePackApi = makeCatalogClient("/api/admin/bundle-packs", "bundle pack");

// ── Admin: page account, purchases, costs ────────────────────────────────
async function _adminGet(path) {
  const { res, data } = await _apiFetch(`GET ${path}`, `${BASE}${path}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data.data;
}

export const fetchPageAccount   = (pageId) => _adminGet(`/api/admin/pages/${pageId}/account`);

// ── Admin: server config (System Monitor → Server & Capacity — read-only) ─
// Server specs are .env-driven now (SERVER_NAME/SERVER_CORES/SERVER_SIZE_GB/
// SERVER_PRICE_BDT/SERVER_DURATION_DAYS) — no save/PUT endpoint exists;
// this is a live dashboard, not a form.
export const fetchServerConfig = () => _adminGet(`/api/admin/server-config`);

// Live worst-case cost/profit preview for a bundle pack's in-progress form
// values (message + product enrichment + storage, checked against
// price_bdt) — same math saved packs carry as cost_* fields.
export const fetchPlanCostPreview = ({ priceBdt, durationDays, baseMessages, maxProducts }) =>
  _adminGet(
    `/api/admin/bundle-packs/cost-preview?price_bdt=${encodeURIComponent(priceBdt)}` +
    `&duration_days=${encodeURIComponent(durationDays)}` +
    `&base_messages=${encodeURIComponent(baseMessages)}` +
    `&max_products=${encodeURIComponent(maxProducts)}`
  );

// Suggest base_messages from the admin's own estimate of daily customer
// volume for a page on this plan x duration_days x a real per-conversation
// message count (currently one logged sample — see backend note).
export const fetchMessageSuggestion = ({ customersPerDay, durationDays }) =>
  _adminGet(
    `/api/admin/bundle-packs/message-suggestion?customers_per_day=${encodeURIComponent(customersPerDay)}` +
    `&duration_days=${encodeURIComponent(durationDays)}`
  );

// ── Admin: saved customer checkout info (autofill memory) ────────────────
export const fetchAdminCustomers = (pageId = "all") =>
  _adminGet(`/api/admin/customers?page_id=${encodeURIComponent(pageId)}`);

export async function deleteAdminCustomer(customerId) {
  const url = `${BASE}/api/admin/customers/${customerId}`;
  const { res, data } = await _apiFetch(`DELETE ${url}`, url, {
    method: "DELETE", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete customer.");
  return data.data;
}

export async function deleteAllCustomersForPage(pageId) {
  const url = `${BASE}/api/admin/pages/${pageId}/customers`;
  const { res, data } = await _apiFetch(`DELETE ${url}`, url, {
    method: "DELETE", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to clear customers.");
  return data.data;
}

export const fetchPagePurchases = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/api/admin/pages/${pageId}/purchases?offset=${offset}&limit=${limit}`);
export const fetchPageCostSummary = (pageId) => _adminGet(`/api/admin/pages/${pageId}/costs/summary`);

// S6.M10 — admin assigns a BundlePack to a page (Appendix F.4 reset).
export async function assignSubscription(pageId, payload) {
  const url = `${BASE}/api/admin/pages/${pageId}/subscription`;
  const { res, data } = await _apiFetch(`POST ${url}`, url, {
    method: "POST", headers: authHeaders(), body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to assign subscription.");
  return data.data;
}

// S6.M14/M15 — admin trigger for the daily subscription lifecycle sweep.
export async function sweepSubscriptionLifecycle() {
  const url = `${BASE}/api/admin/pages/subscription/lifecycle-sweep`;
  const { res, data } = await _apiFetch(`POST ${url}`, url, {
    method: "POST", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Sweep failed.");
  return data.data;
}

// ── System Monitor (N50) ──────────────────────────────────────────────────
// The System Monitor (/api/ops/*) needs the admin JWT. Access tokens (nxops_…)
// from the Tokens tab are for the Bot Tester only (/api/ops/tester/*).
async function _adminSend(method, path, body) {
  const url = `${BASE}${path}`;
  const { res, data } = await _apiFetch(`${method} ${path}`, url, {
    method, headers: authHeaders(), ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data?.success) throw new Error(data?.errors?.[0]?.message || data?.message || "Request failed.");
  return data;
}

export const fetchOpsHealth = () => _adminGet(`/api/ops/health`);
export const fetchOpsMetrics = () => _adminGet(`/api/ops/metrics`);
export const fetchOpsVersion = () => _adminGet(`/api/ops/version`);
export const fetchOpsStorage = () => _adminGet(`/api/ops/storage`);
export const fetchOpsWorkers = () => _adminGet(`/api/ops/workers`);
export const fetchOpsErrors = ({ source = "", hours = 168 } = {}) =>
  _adminGet(`/api/ops/errors?${new URLSearchParams({ ...(source ? { source } : {}), hours })}`);
export const fetchOpsError = (id) => _adminGet(`/api/ops/errors/${id}`);
export const fetchOpsLogs = ({ source = "all", level = "", q = "", rid = "", sinceMinutes = 60, limit = 200 } = {}) => {
  const params = new URLSearchParams({ source, since_minutes: sinceMinutes, limit });
  if (level) params.set("level", level);
  if (q) params.set("q", q);
  if (rid) params.set("rid", rid);
  return _adminGet(`/api/ops/logs?${params}`);
};
export const dismissOpsError = async (id) => (await _adminSend("DELETE", `/api/admin/ops/errors/${id}`)).data;
export const startOpsCleanup = async () => _adminSend("POST", `/api/admin/ops/cleanup`);
export const updateOpsSettings = async (payload) => _adminSend("PUT", `/api/admin/ops/settings`, payload);
export const fetchOpsTokens = () => _adminGet(`/api/admin/ops/tokens`);
export const createOpsToken = async (payload) => _adminSend("POST", `/api/admin/ops/tokens`, payload);
export const regenerateOpsToken = async (id, expiresInHours) =>
  _adminSend("POST", `/api/admin/ops/tokens/${id}/regenerate`, expiresInHours ? { expires_in_hours: expiresInHours } : {});
export const revokeOpsToken = async (id) => _adminSend("POST", `/api/admin/ops/tokens/${id}/revoke`);
export const deleteOpsToken = async (id) => _adminSend("DELETE", `/api/admin/ops/tokens/${id}`);
export const fetchOpsTokenAccessLog = (id) => _adminGet(`/api/admin/ops/tokens/${id}/access-log`);
// Pages an access token can be bound to.
export const fetchTokenPages = () => _adminGet("/api/ops/tester/pages?limit=25");

// ── Mid-period top-up + subscription history ─────────────────────────────

// Real cost for a proposed top-up, computed live from the same rates the
// BundlePack profit calculator uses — no more guessing what to charge.
export async function fetchTopupCostPreview(pageId, { messages = 0 } = {}) {
  const params = new URLSearchParams({ messages });
  const url = `${BASE}/api/admin/pages/${pageId}/topup/cost-preview?${params}`;
  const { res, data } = await _apiFetch(`GET ${url}`, url, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to compute top-up cost.");
  return data.data;
}

// Adds messages to the page's CURRENT period. Does NOT extend the end date —
// a top-up buys quantity, not time. Messages only — product slots can't be
// topped up (assign a new subscription instead).
export async function applyTopup(pageId, payload) {
  const url = `${BASE}/api/admin/pages/${pageId}/topup`;
  const { res, data } = await _apiFetch(`POST ${url}`, url, {
    method: "POST", headers: authHeaders(), body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Top-up failed.");
  return data.data;
}

// Toggle the owner's hard-delete button on/off.
export async function setDeletePermission(pageId, enabled) {
  const url = `${BASE}/api/admin/pages/${pageId}/delete-permission`;
  const { res, data } = await _apiFetch(`POST ${url}`, url, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ enabled }),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update delete permission.");
  return data.data;
}

// Period-grouped history for one page (admin view).
export const fetchPageSubscriptionHistory = (pageId) =>
  _adminGet(`/api/admin/pages/${pageId}/subscription-history`);

// Pages whose plan lapses soon — the admin's call list.
export const fetchExpiringSoon = (days = 7) =>
  _adminGet(`/api/admin/pages/subscriptions/expiring-soon?days=${days}`);

// S6.M17 — bulk admin view: every page + subscription snapshot in one call.
export const fetchAllPageSubscriptions = () => _adminGet(`/api/admin/pages/subscriptions`);

// Failed product uploads (admin)
export const fetchFailedProducts = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/api/admin/pages/${pageId}/failed-products?offset=${offset}&limit=${limit}`);

export async function deleteFailedProduct(pageId, fpId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/failed-products/${fpId}`, {
    method: "DELETE", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete row.");
  return data.data;
}

export async function clearFailedProducts(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/failed-products`, {
    method: "DELETE", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to clear.");
  return data.data;
}

// S6.M5 — download an invoice PDF blob and trigger a browser save-as.
// Shared helper for both admin + page-owner surfaces. `tokenKind` picks
// which localStorage token gets sent as the Bearer header.
async function _downloadInvoicePdf(url, tokenKind /* "admin" | "page" */) {
  const tokenKey = tokenKind === "page" ? "page_token" : "admin_token";
  const token = localStorage.getItem(tokenKey);
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok) {
    // Backend returns JSON error via ApiErrorResponse when it isn't a PDF.
    let msg = "Failed to download invoice.";
    try { msg = (await res.json()).message || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const cd = res.headers.get("Content-Disposition") || "";
  const m = cd.match(/filename="?([^"]+)"?/i);
  const filename = m ? m[1] : "invoice.pdf";
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
}

export const downloadAdminInvoicePdf = (pageId, purchaseId) =>
  _downloadInvoicePdf(
    `${BASE}/api/admin/pages/${pageId}/purchases/${purchaseId}/invoice.pdf`,
    "admin",
  );

export const downloadMyInvoicePdf = (purchaseId) =>
  _downloadInvoicePdf(
    `${BASE}/api/page/purchases/${purchaseId}/invoice.pdf`,
    "page",
  );

// ── Page-owner: login, profile, my account, my costs ────────────────────
export async function pageLogin(page_username, page_password, turnstile_token = null) {
  const res = await safeFetch(`${BASE}/api/auth/page/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page_username, page_password, turnstile_token }),
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Server error: ${res.status} ${res.statusText}`);
  }
  if (!res.ok || !data.success) throw new Error(data.message || "Login failed.");
  // Returns {access_token, refresh_token, token_type} since S2.M3.
  return data.data;
}


// S2.M3 — rotate token pair. Returns new {access_token, refresh_token, token_type}.
export async function refreshTokens(refresh_token) {
  const res = await safeFetch(`${BASE}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token }),
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Server error: ${res.status} ${res.statusText}`);
  }
  if (!res.ok || !data.success) throw new Error(data.message || "Refresh failed.");
  return data.data;
}


// Helper for admin API calls with automatic token refresh
async function adminFetch(url, opts = {}) {
  return authedFetch(url, opts, "admin");
}

// N7 — revoke the refresh token on the server when the user signs out.
// Fire-and-forget: logout must never fail visibly, and an older backend
// without this endpoint simply answers 404.
export function logoutRequest(refresh_token) {
  if (!refresh_token) return;
  fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token }),
    keepalive: true,
  }).catch(() => {});
}

// S10 — single-flight token refresh.
// The backend rotates refresh tokens: the first /refresh revokes the token it
// was given. When several requests hit 401 at once (dashboards fire 3-5
// queries together), each one used to refresh with the SAME token, so all but
// the first were rejected and the user was logged out. Now every caller in
// this tab awaits one shared refresh, and tabs take turns through the Web
// Locks API; a tab that waited re-reads localStorage and skips the network
// call if another tab already rotated the pair.
const _refreshInFlight = {};

function _tokenKeys(tokenKind) {
  return tokenKind === "page"
    ? { accessKey: "page_token", refreshKey: "page_refresh_token" }
    : { accessKey: "admin_token", refreshKey: "admin_refresh_token" };
}

function _refreshOnce(tokenKind) {
  if (_refreshInFlight[tokenKind]) return _refreshInFlight[tokenKind];
  const { accessKey, refreshKey } = _tokenKeys(tokenKind);
  const seenBefore = localStorage.getItem(refreshKey);

  const rotate = async () => {
    const current = localStorage.getItem(refreshKey);
    if (!current) throw new Error("NO_REFRESH_TOKEN");
    if (current !== seenBefore) return; // another tab rotated while we waited
    const pair = await refreshTokens(current);
    localStorage.setItem(accessKey, pair.access_token);
    localStorage.setItem(refreshKey, pair.refresh_token);
  };

  const run = navigator.locks?.request
    ? navigator.locks.request(`nx-refresh-${tokenKind}`, rotate)
    : rotate();
  _refreshInFlight[tokenKind] = Promise.resolve(run).finally(() => {
    delete _refreshInFlight[tokenKind];
  });
  return _refreshInFlight[tokenKind];
}

// S2.M3 — thin authed fetch wrapper: on 401 with a refresh token on hand,
// refreshes once (shared, see above), then retries the original request.
// tokenKind is "admin" | "page" so we know which slots to update.
export async function authedFetch(url, opts = {}, tokenKind = "admin") {
  const { accessKey, refreshKey } = _tokenKeys(tokenKind);

  const attempt = () => {
    const token = localStorage.getItem(accessKey);
    const headers = {
      // FormData bodies need the browser-generated multipart boundary.
      ...(opts.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(opts.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    return fetch(url, { ...opts, headers });
  };

  let res = await attempt();
  if (res.status !== 401) return res;

  if (!localStorage.getItem(refreshKey)) return res;
  try {
    await _refreshOnce(tokenKind);
    return await attempt();
  } catch {
    localStorage.removeItem(accessKey);
    localStorage.removeItem(refreshKey);
    return res;
  }
}

// S2.M2 (pivoted) — admin-triggered page password reset. Backend generates
// a fresh password + invalidates every existing session for the page and
// returns the plaintext ONCE for admin to hand over.
export async function adminResetPagePassword(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/reset-password`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Password reset failed.");
  return data.data;
}

// S4.M2 — webhook subscription health for a page.
export async function fetchWebhookHealth(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/webhook-health`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Webhook health check failed.");
  return data.data;
}

function _pageAuthHeaders() {
  const token = localStorage.getItem("page_token");
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export async function pageMe() {
  const res = await authedFetch(`${BASE}/api/page/me`, {}, "page");
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load profile.");
  return data.data;
}

// ── Connect Facebook Page (Facebook Login for Business) ─────────────────
async function _pageJson(res, fallback) {
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || fallback);
  return data.data;
}

export async function getMetaOAuthStartUrl() {
  const res = await authedFetch(`${BASE}/api/page/meta/oauth/start`, {}, "page");
  return (await _pageJson(res, "Could not start the Facebook connection.")).url;
}

export async function getMetaSelection(sid) {
  const res = await authedFetch(`${BASE}/api/page/meta/oauth/selection?sid=${encodeURIComponent(sid)}`, {}, "page");
  return (await _pageJson(res, "This page selection has expired.")).pages;
}

export async function selectMetaPage(sid, metaPageId) {
  const res = await authedFetch(`${BASE}/api/page/meta/oauth/select`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ selection_id: sid, meta_page_id: metaPageId }),
  }, "page");
  return _pageJson(res, "Could not connect this Page.");
}

export async function disconnectMyMeta() {
  const res = await authedFetch(`${BASE}/api/page/meta/disconnect`, { method: "POST" }, "page");
  return _pageJson(res, "Could not disconnect the Facebook Page.");
}

// Page owner deletes their own account and all of its data (password + Page name confirm it).
export async function deleteMyAccount({ password, confirmName }) {
  const res = await authedFetch(`${BASE}/api/page/me/delete-account`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password, confirm_name: confirmName }),
  }, "page");
  return _pageJson(res, "Could not delete the account.");
}

// ── Manager accounts ───────────────────────────────────────────────────────
// One helper for both sides (a manager's own panel and the super admin's Managers screens): admin token,
// JSON in and out, the server's message as the error.
async function _staff(path, { method = "GET", body } = {}) {
  const res = await adminFetch(`${BASE}${path}`, {
    method,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || !data?.success) {
    const first = Array.isArray(data?.detail) ? data.detail[0]?.msg : data?.detail;
    throw new Error(data?.message || first || "Request failed.");
  }
  return data.data;
}

// manager panel
export const managerMe = () => _staff("/api/manager/me");
export const managerUpdateMe = (body) => _staff("/api/manager/me", { method: "PUT", body });
export const managerChangePassword = (body) => _staff("/api/manager/me/password", { method: "POST", body });
export const managerPages = () => _staff("/api/manager/pages");
export const managerRegisterPage = (body) => _staff("/api/manager/pages", { method: "POST", body });
export const managerPage = (id) => _staff(`/api/manager/pages/${id}`);
export const managerSetPageBot = (id, off) => _staff(`/api/manager/pages/${id}/bot`, { method: "PUT", body: { off } });
export const managerPageConnection = (id) => _staff(`/api/manager/pages/${id}/connection`);
export const managerPageProducts = (id, offset = 0, limit = 20) => _staff(`/api/manager/pages/${id}/products?offset=${offset}&limit=${limit}`);
export const managerPackages = () => _staff("/api/manager/packages");
export const managerRequests = () => _staff("/api/manager/requests");
export const managerSendRequest = (pageId, kind, data) => _staff(`/api/manager/pages/${pageId}/requests`, { method: "POST", body: { kind, data } });

// super admin: managers and their requests
export const fetchManagers = () => _staff("/api/admin/managers");
export const createManager = (body) => _staff("/api/admin/managers", { method: "POST", body });
export const updateManager = (id, body) => _staff(`/api/admin/managers/${id}`, { method: "PUT", body });
export const resetManagerPassword = (id) => _staff(`/api/admin/managers/${id}/reset-password`, { method: "POST" });
// variants: attribute names (admin)
export const fetchAttributes = () => _staff("/api/admin/attributes");
export const createAttribute = (body) => _staff("/api/admin/attributes", { method: "POST", body });
export const updateAttribute = (id, body) => _staff(`/api/admin/attributes/${id}`, { method: "PUT", body });

export const reassignPageManager = (pageId, managerId) => _staff(`/api/admin/pages/${pageId}/manager`, { method: "PUT", body: { manager_id: managerId || null } });
export const fetchManagerRequests = (status) => _staff(`/api/admin/manager-requests${status ? `?status=${status}` : ""}`);
export const approveManagerRequest = (id) => _staff(`/api/admin/manager-requests/${id}/approve`, { method: "POST" });
export const rejectManagerRequest = (id, note) => _staff(`/api/admin/manager-requests/${id}/reject`, { method: "POST", body: { note: note || null } });

// Page owner: request account deletion (the admin approves it), read its state, or cancel it.
export async function getMyDeleteRequest() {
  const res = await authedFetch(`${BASE}/api/page/me/delete-request`, {}, "page");
  return _pageJson(res, "Could not load the deletion request.");
}
export async function requestMyDeletion() {
  const res = await authedFetch(`${BASE}/api/page/me/delete-request`, { method: "POST" }, "page");
  return _pageJson(res, "Could not send the deletion request.");
}
export async function cancelMyDeletion() {
  const res = await authedFetch(`${BASE}/api/page/me/delete-request`, { method: "DELETE" }, "page");
  return _pageJson(res, "Could not cancel the deletion request.");
}

// Admin: the owners' deletion requests, and the decision on each.
export const fetchDeletionRequests = () => _adminGet("/api/admin/deletion-requests");
async function _deletionDecision(id, action, body) {
  const url = `${BASE}/api/admin/deletion-requests/${id}/${action}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Request failed.");
  return data.data;
}
export const approveDeletionRequest = (id) => _deletionDecision(id, "approve");
export const rejectDeletionRequest = (id, note) => _deletionDecision(id, "reject", { note: note || null });

// Public: status of a Meta data-deletion request (shown on /data-deletion?code=).
export async function unlockMetaReview(password) {
  const res = await fetch(`${BASE}/api/site/meta-review`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 429) throw new Error("Too many attempts. Please wait a few minutes.");
  if (!res.ok || !data.success) throw new Error(res.status === 403 ? "Wrong password." : "This guide is not available.");
  return data.data;
}

export async function getDataDeletionStatus(code) {
  const res = await fetch(`${BASE}/api/meta/data-deletion-status?code=${encodeURIComponent(code)}`);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Unknown confirmation code.");
  return data.data;
}

export async function pageMeAccount() {
  const res = await fetch(`${BASE}/api/page/me/account`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load account.");
  return data.data;
}

// ── S6.M18 — merchant read-only subscription views ──────────────────────
export async function fetchMySubscription() {
  const res = await fetch(`${BASE}/api/page/subscription`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load subscription.");
  return data.data;
}

export async function fetchAvailableBundlePacks() {
  const res = await fetch(`${BASE}/api/page/bundle-packs`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load packs.");
  return data.data;
}

// Period-grouped history for the signed-in page. Same payload shape as the
// admin endpoint so both panels share one component.
export async function fetchMySubscriptionHistory() {
  const res = await fetch(`${BASE}/api/page/subscription-history`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load history.");
  return data.data;
}

export async function fetchMySubscriptionAlerts() {
  const res = await fetch(`${BASE}/api/page/subscription-alerts`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load alerts.");
  return data.data;
}

// ── S6.M5 — page-owner: read own purchases ───────────────────────────────
export async function listMyPurchases({ offset = 0, limit = 50 } = {}) {
  const url = new URL(`${BASE}/api/page/purchases`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load purchases.");
  return data.data;
}


// ── Products ──────────────────────────────────────────────────────────────────


// ── Adaptive multi-vector pipeline (admin) ─────────────────────────────────

export async function fetchAdaptiveOverview(pageId) {
  const url = new URL(`${BASE}/api/admin/adaptive/overview`);
  if (pageId) url.searchParams.set("page_id", pageId);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load adaptive overview.");
  return data.data;
}

export async function fetchAdaptiveProducts({ pageId, status, tier, offset = 0, limit = 50 } = {}) {
  const url = new URL(`${BASE}/api/admin/adaptive/products`);
  if (pageId) url.searchParams.set("page_id", pageId);
  if (status) url.searchParams.set("status", status);
  if (tier)   url.searchParams.set("tier", tier);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load adaptive products.");
  return data.data;
}

export async function reprocessAdaptiveProducts(payload) {
  const res = await fetch(`${BASE}/api/admin/adaptive/reprocess`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload || {}),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Reprocess failed.");
  return data.data;
}

export async function clearAdaptiveQueryCache() {
  const res = await fetch(`${BASE}/api/admin/adaptive/query-cache/clear`, {
    method: "POST",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to clear query cache.");
  return data.data;
}

// ── Product Upload Flow (NEW - Aug 2026) ───────────────────────────────────

// PAGE OWNER: Submit product
export async function submitProductUpload(productData) {
  const { res, data } = await _apiFetch("submitProductUpload", `${BASE}/api/page/uploads`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify(productData),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to submit product.");
  return data;
}

// PAGE OWNER: attribute names usable on variants
export async function fetchPageAttributes() {
  const { res, data } = await _apiFetch("fetchPageAttributes", `${BASE}/api/page/attributes`, { headers: authHeaders() });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load attributes.");
  return data.data;
}

// PAGE OWNER: order actions — approve / delete / mark-payment-correction
export async function approveOrder(orderId) {
  const res = await fetch(`${BASE}/api/page/orders/${orderId}/approve`, {
    method: "POST", headers: _pageAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Approve failed.");
  return data.data;
}

export async function deleteOrder(orderId) {
  const res = await fetch(`${BASE}/api/page/orders/${orderId}`, {
    method: "DELETE", headers: _pageAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Delete failed.");
  return data.data;
}

// Owner clicks "Wrong Payment Data". Returns { meta_window_closed: true }
// when the customer's Messenger 24h window is closed (backend returns 409).
export async function markPaymentCorrection(orderId) {
  const res = await fetch(`${BASE}/api/page/orders/${orderId}/mark-payment-correction`, {
    method: "POST", headers: _pageAuthHeaders(),
  });
  const data = await res.json();
  if (res.status === 409 && data?.detail?.error === "meta_window_closed") {
    return { meta_window_closed: true, message: data.detail.message };
  }
  if (!res.ok || !data.success) throw new Error(data.message || "Action failed.");
  return data.data;
}

// PAGE OWNER: S7.M4 — Gate G4 cost preview before batch submit.
export async function estimateUploadsCost(uploadIds) {
  const { res, data } = await _apiFetch(
    `estimateUploadsCost (${uploadIds.length} items)`,
    `${BASE}/api/page/uploads/estimate-cost`,
    { method: "POST", headers: authHeaders(), body: JSON.stringify({ upload_ids: uploadIds }) },
  );
  if (!res.ok || !data.success) throw new Error(data.message || "Cost estimate failed.");
  return data.data;
}

// PAGE OWNER: S7.M2 — before creating a draft, check if a product with the
// same name already exists on this page (as a live product or an active
// upload). Returns { duplicate: null | {...} }.
export async function checkDuplicateUpload(productName, excludeUploadId = null) {
  const url = new URL(`${BASE}/api/page/uploads/check-duplicate`);
  url.searchParams.set("name", productName);
  if (excludeUploadId) url.searchParams.set("exclude_upload_id", excludeUploadId);
  const { res, data } = await _apiFetch(
    `checkDuplicateUpload "${productName}"`, url, { headers: authHeaders() },
  );
  if (!res.ok || !data.success) throw new Error(data.message || "Duplicate check failed.");
  return data.data;
}

// PAGE OWNER: S7.M2 — overlay new upload data onto an existing live product
// (chosen from the duplicate-merge dialog). Skips the draft/approve flow.
export async function mergeIntoLiveProduct(productId, productData) {
  const { res, data } = await _apiFetch(
    `mergeIntoLiveProduct ${productId}`,
    `${BASE}/api/page/products/${productId}/merge`,
    { method: "POST", headers: authHeaders(), body: JSON.stringify(productData) },
  );
  if (!res.ok || !data.success) throw new Error(data.message || "Merge failed.");
  return data;
}

// PAGE OWNER: List their uploads
export async function fetchPageUploadsList(offset = 0, limit = 20) {
  const url = new URL(`${BASE}/api/page/uploads`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const { res, data } = await _apiFetch("fetchPageUploadsList", url, { headers: authHeaders() });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load uploads.");
  return data;
}

// PAGE OWNER: Get single upload details
export async function getPageUploadDetails(uploadId) {
  const { res, data } = await _apiFetch(`getPageUploadDetails ${uploadId}`, `${BASE}/api/page/uploads/${uploadId}`, {
    headers: authHeaders(),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load upload details.");
  return data;
}

// PAGE OWNER: Update/edit upload (draft only)
export async function updateProductUpload(uploadId, productData) {
  const { res, data } = await _apiFetch(`updateProductUpload ${uploadId}`, `${BASE}/api/page/uploads/${uploadId}`, {
    method: "PATCH", headers: authHeaders(), body: JSON.stringify(productData),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update product.");
  return data;
}

// PAGE OWNER: Submit product for admin review
export async function submitProductForReview(uploadId) {
  const { res, data } = await _apiFetch(`submitProductForReview ${uploadId}`, `${BASE}/api/page/uploads/${uploadId}/submit-for-review`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({}),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to submit for review.");
  return data;
}

// PAGE OWNER: Bulk submit products for admin review (background job - non-blocking)
export async function bulkSubmitProductsForReview(uploadIds) {
  const token = localStorage.getItem("page_token");
  const { res, data } = await _apiFetch(`bulkSubmitProductsForReview (${uploadIds.length} items)`, `${BASE}/api/page/uploads/bulk-submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ upload_ids: uploadIds }),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Bulk submission failed.");
  return data;
}

// PAGE OWNER: Delete upload (draft or rejected only)
export async function deleteProductUpload(uploadId) {
  const { res, data } = await _apiFetch(`deleteProductUpload ${uploadId}`, `${BASE}/api/page/uploads/${uploadId}`, {
    method: "DELETE", headers: authHeaders(),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete upload.");
  return data;
}

// PAGE OWNER: Bulk upload via CSV
export async function uploadProductsCSV(file) {
  const formData = new FormData();
  formData.append("file", file);
  const token = localStorage.getItem("page_token");
  logInfo("[API →] uploadProductsCSV", { filename: file.name, size: file.size });
  const res = await fetch(`${BASE}/api/page/uploads/csv`, {
    method: "POST",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    logWarn("[API ✗] uploadProductsCSV", { status: res.status, message: data?.message });
    throw new Error(data.message || "Failed to upload CSV.");
  }
  logInfo("[API ✓] uploadProductsCSV", { status: res.status, created: data.data?.created });
  return data;
}

// PAGE OWNER: demo CSV with one column per chosen attribute key
export async function fetchProductsCsvTemplate(attributeKeys = []) {
  const url = new URL(`${BASE}/api/page/uploads/csv-template`);
  url.searchParams.set("attributes", attributeKeys.join(","));
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to download the demo CSV.");
  }
  return res.blob();
}

// ADMIN: List pending uploads
export async function fetchPendingUploads(offset = 0, limit = 20) {
  const url = new URL(`${BASE}/api/admin/product-uploads/pending`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const { res, data } = await _apiFetch("fetchPendingUploads", url, { headers: authHeaders() });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load pending uploads.");
  return data;
}

// ADMIN: pending uploads as products (variants together, with the short code); returned as flat rows
export async function fetchPendingGroups() {
  const url = new URL(`${BASE}/api/admin/product-uploads/pending-groups`);
  url.searchParams.set("limit", 10000);
  const { res, data } = await _apiFetch("fetchPendingGroups", url, { headers: authHeaders() });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load pending uploads.");
  return { ...data, data: (data.data || []).flatMap((g) => g.items.map((i) => ({ ...i, code: g.code }))) };
}

// ADMIN: approve / reject every variant of one product
export async function approveProductGroup(pageId, groupKey) {
  const { res, data } = await _apiFetch("approveProductGroup", `${BASE}/api/admin/product-uploads/groups/approve`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ page_id: pageId, group_key: groupKey }),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to approve the product.");
  return data;
}

export async function rejectProductGroup(pageId, groupKey, reason) {
  const { res, data } = await _apiFetch("rejectProductGroup", `${BASE}/api/admin/product-uploads/groups/reject`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ page_id: pageId, group_key: groupKey, rejection_reason: reason }),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to reject the product.");
  return data;
}

// ADMIN: Get upload details
export async function getUploadDetails(uploadId) {
  const { res, data } = await _apiFetch(`getUploadDetails ${uploadId}`, `${BASE}/api/admin/product-uploads/${uploadId}`, {
    headers: authHeaders(),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load upload details.");
  return data;
}

// ADMIN: Approve upload
export async function approveUpload(uploadId, payload = {}) {
  const { res, data } = await _apiFetch(`approveUpload ${uploadId}`, `${BASE}/api/admin/product-uploads/${uploadId}/approve`, {
    method: "POST", headers: authHeaders(),
    body: JSON.stringify({ admin_notes: payload.admin_notes || null, ...payload }),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to approve upload.");
  return data;
}

// ADMIN: Reject upload
export async function rejectUpload(uploadId, payload = {}) {
  const { res, data } = await _apiFetch(`rejectUpload ${uploadId}`, `${BASE}/api/admin/product-uploads/${uploadId}/reject`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify(payload),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to reject upload.");
  return data;
}

// ADMIN: Bulk approve uploads (background job with intelligent batching)
export async function bulkApproveUploads(uploadIds) {
  const { res, data } = await _apiFetch(`bulkApproveUploads (${uploadIds.length} items)`, `${BASE}/api/admin/product-uploads/bulk-approve`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ upload_ids: uploadIds }),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Bulk approval failed.");
  return data;
}

// ADMIN: Get active (pending/processing) jobs, optionally for a specific page
export async function fetchActiveAdminJobs(pageId = null) {
  const url = new URL(`${BASE}/api/admin/jobs/active`);
  if (pageId) url.searchParams.set("page_id", pageId);
  const res = await authedFetch(url.toString(), {}, "admin");
  if (!res.ok) return [];
  const data = await res.json();
  const jobs = data?.data || data;
  return Array.isArray(jobs) ? jobs : [];
}

// ADMIN: Delete a completed/failed job record
export async function deleteAdminJob(jobId) {
  const { res } = await _apiFetch(`deleteAdminJob ${jobId}`, `${BASE}/api/admin/jobs/${jobId}`, {
    method: "DELETE", headers: authHeaders(),
  });
  return res.ok;
}

// S9 — job progress over SSE with a one-time stream ticket.
// EventSource cannot send an Authorization header, so the stream used to carry
// the access JWT in its URL (where proxies log it). Now the Bearer token is
// traded for a 60-second, single-use ticket first. If the backend doesn't
// have the ticket endpoint yet (older deploy), fall back to the old ?token=
// URL so the two repos can be deployed in either order.
const _STREAM_FALLBACK_POLL_MS = 2000;

async function _jobStreamUrl(kind, jobId) {
  const tokenKey = kind === "page" ? "page_token" : "admin_token";
  const base = `${BASE}/api/${kind}/jobs/${jobId}`;
  try {
    const res = await authedFetch(`${base}/stream-ticket`, { method: "POST" }, kind);
    if (res.ok) {
      const data = await res.json();
      const ticket = data?.data?.ticket;
      if (ticket) return `${base}/stream?ticket=${encodeURIComponent(ticket)}`;
    }
  } catch {
    // network hiccup — use the legacy URL below
  }
  const token = localStorage.getItem(tokenKey);
  return `${base}/stream${token ? `?token=${encodeURIComponent(token)}` : ""}`;
}

function _streamJobProgress(kind, jobId, onUpdate, onComplete, onError) {
  const tag = kind === "page" ? "[SSE PAGE]" : "[SSE ADMIN]";
  const poll = kind === "page" ? pollPageJobProgressInternal : pollAdminJobProgressInternal;
  let eventSource = null;
  let fallbackInterval = null;
  let stopped = false;

  logInfo(`${tag} Starting stream`, { jobId });

  function fallbackToPoll() {
    if (stopped) return;
    poll(jobId, onUpdate, onComplete, onError, _STREAM_FALLBACK_POLL_MS, (interval) => {
      fallbackInterval = interval;
    });
  }

  _jobStreamUrl(kind, jobId).then((url) => {
    if (stopped) return;
    try {
      eventSource = new EventSource(url);
    } catch (err) {
      logWarn(`${tag} SSE not supported, falling back to polling`, { jobId, error: err.message });
      fallbackToPoll();
      return;
    }

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        logInfo(`${tag} Update`, {
          jobId,
          status: data.status,
          processed: data.processed_items,
          failed: data.failed_items,
          total: data.total_items,
          percent: data.progress_percent,
        });

        if (onUpdate) onUpdate(data);

        if (data.status === "done" || data.final_status === "completed" || data.final_status === "failed") {
          const resolved = data.final_status || data.status;
          logInfo(`${tag} Job finished`, { jobId, resolved, processed: data.processed_items });
          eventSource.close();
          if (onComplete) onComplete(data);
        }
      } catch (err) {
        logError(`${tag} Parse error`, { jobId, error: err.message });
      }
    };

    eventSource.onerror = () => {
      logWarn(`${tag} Connection error — falling back to polling`, { jobId });
      eventSource.close();
      fallbackToPoll();
    };
  });

  return () => {
    logInfo(`${tag} Stopping stream`, { jobId });
    stopped = true;
    if (eventSource) eventSource.close();
    if (fallbackInterval) clearInterval(fallbackInterval);
  };
}

// Stream job progress via SSE (page owner). Falls back to polling if SSE fails.
export function streamPageJobProgress(jobId, onUpdate, onComplete, onError) {
  return _streamJobProgress("page", jobId, onUpdate, onComplete, onError);
}

/**
 * Poll page job progress (fallback to SSE, or direct polling if SSE unavailable)
 * Internal function used by both direct polling and SSE fallback
 */
function pollPageJobProgressInternal(jobId, onUpdate, onComplete, onError, intervalMs = 500, captureInterval = null) {
  const url = new URL(`${BASE}/api/page/jobs/${jobId}`);   // login token travels in the Authorization header

  logInfo(`[POLL PAGE] Starting polling`, { jobId, intervalMs });

  let isRunning = true;
  const pollInterval = setInterval(async () => {
    if (!isRunning) return;

    try {
      const res = await fetch(url.toString(), { headers: authHeaders() });
      if (!res.ok) {
        logError("[POLL PAGE] HTTP error", { jobId, status: res.status });
        isRunning = false;
        clearInterval(pollInterval);
        onError?.(`HTTP ${res.status}`);
        return;
      }

      const data = await res.json();
      logInfo("[POLL PAGE] Update", {
        jobId,
        status: data.status,
        processed: data.processed_items,
        failed: data.failed_items,
        total: data.total_items,
      });

      if (onUpdate) onUpdate(data);

      if (data.status === "completed" || data.status === "failed") {
        logInfo("[POLL PAGE] Job finished", { jobId, status: data.status, processed: data.processed_items });
        isRunning = false;
        clearInterval(pollInterval);
        if (onComplete) onComplete(data);
      }
    } catch (err) {
      logError("[POLL PAGE] Error", { jobId, error: err.message });
      isRunning = false;
      clearInterval(pollInterval);
      if (onError) onError(err.message);
    }
  }, intervalMs);

  if (captureInterval) captureInterval(pollInterval);

  return () => {
    console.log("[POLL PAGE] Stopping");
    isRunning = false;
    clearInterval(pollInterval);
  };
}

/**
 * Poll page job progress (legacy, direct polling without SSE)
 * For backward compatibility, but new code should use streamPageJobProgress()
 */
export function pollPageJobProgress(jobId, onUpdate, onComplete, onError) {
  return pollPageJobProgressInternal(jobId, onUpdate, onComplete, onError, 2000);
}

// Stream job progress via SSE (admin). Falls back to polling if SSE fails.
export function streamAdminJobProgress(jobId, onUpdate, onComplete, onError) {
  return _streamJobProgress("admin", jobId, onUpdate, onComplete, onError);
}

/**
 * Poll admin job progress (fallback to SSE, or direct polling if SSE unavailable)
 * Internal function used by both direct polling and SSE fallback
 */
function pollAdminJobProgressInternal(jobId, onUpdate, onComplete, onError, intervalMs = 500, captureInterval = null) {
  const url = new URL(`${BASE}/api/admin/jobs/${jobId}`);   // login token travels in the Authorization header

  logInfo("[POLL ADMIN] Starting polling", { jobId, intervalMs });
  console.log(`[POLL ADMIN] Starting polling every ${intervalMs}ms for job`, jobId);

  let isRunning = true;
  const pollInterval = setInterval(async () => {
    if (!isRunning) return;

    try {
      const res = await fetch(url.toString(), { headers: authHeaders() });
      if (!res.ok) {
        console.error("[POLL ADMIN] HTTP error:", res.status);
        isRunning = false;
        clearInterval(pollInterval);
        onError?.(`HTTP ${res.status}`);
        return;
      }

      const data = await res.json();
      console.log("[POLL ADMIN] Received:", {
        processed: data.processed_items,
        failed: data.failed_items,
        total: data.total_items,
        status: data.status
      });

      if (onUpdate) onUpdate(data);

      if (data.status === "completed" || data.status === "failed") {
        console.log("[POLL ADMIN] Job finished:", data.status);
        logInfo("[POLL ADMIN] Job finished", { jobId, status: data.status, processed: data.processed_items });
        isRunning = false;
        clearInterval(pollInterval);
        if (onComplete) onComplete(data);
      }
    } catch (err) {
      console.error("[POLL ADMIN] Error:", err);
      logError("[POLL ADMIN] Polling error", { jobId, error: err.message });
      isRunning = false;
      clearInterval(pollInterval);
      if (onError) onError(err.message);
    }
  }, intervalMs);

  if (captureInterval) captureInterval(pollInterval);

  return () => {
    console.log("[POLL ADMIN] Stopping");
    isRunning = false;
    clearInterval(pollInterval);
  };
}

/**
 * Poll admin job progress (legacy, direct polling without SSE)
 * For backward compatibility, but new code should use streamAdminJobProgress()
 */
export function pollAdminJobProgress(jobId, onUpdate, onComplete, onError) {
  return pollAdminJobProgressInternal(jobId, onUpdate, onComplete, onError, 2000);
}

// ── Business Profile (Page Owner) ─────────────────────────────────────────────
export async function getBusinessProfileStatus() {
  const res = await fetch(`${BASE}/api/page/business-info/status`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to check profile status.");
  return data.data;
}

export async function getBusinessProfile() {
  const res = await fetch(`${BASE}/api/page/business-info`, {
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load business profile.");
  return data.data;
}

export async function updateBusinessProfile(profileData) {
  const res = await fetch(`${BASE}/api/page/business-info`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to save business profile.");
  return data.data;
}

export async function fetchBusinessTypes() {
  const res = await fetch(`${BASE}/api/page/business-info/types`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load business types.");
  return data.data;
}

// PAGE OWNER: Selling switch — "continue" (sold normally) or "hold" (hidden
// from the bot until continued; existing orders untouched).
export async function updateProductSelling(productId, saleStatus) {
  const res = await fetch(`${BASE}/api/page/products/${productId}/selling`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ sale_status: saleStatus }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update selling.");
  return data.data;
}

// PAGE OWNER: OrderGroups (one per customer checkout). Each group carries
// up to two sections (normal + preorder) underneath. `statusFilter` narrows
// the list to groups with at least one section in that status.
export async function fetchAllOrders(statusFilter = "all") {
  const url = new URL(`${BASE}/api/page/orders`);
  if (statusFilter && statusFilter !== "all") {
    url.searchParams.set("status", statusFilter);
  }
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load orders.");
  return data.data?.groups || [];
}

// PAGE OWNER: flag customers who keep placing fake orders. A flag silences the bot for that
// customer on this Page for the chosen days; nothing is shared with other Pages.
async function flagsFetch(path, options = {}) {
  const res = await fetch(`${BASE}/api/page/flags${path}`, { ...options, headers: { ...authHeaders(), "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await res.json();
  if (!res.ok || !data.success) {
    const first = Array.isArray(data.detail) ? data.detail[0]?.msg : data.detail;
    throw new Error(data.message || first || "Request failed.");
  }
  return data;
}

export const fetchFlags = async () => (await flagsFetch("")).data;
export const fetchFlagSuggestions = async () => (await flagsFetch("/suggestions")).data;
export const flagCustomer = async ({ orderId, psid, days, note }) =>
  flagsFetch("", { method: "POST", body: JSON.stringify({ order_id: orderId || null, psid: psid || null, days, note: note || null }) });
export const unflagCustomer = async (id) => flagsFetch(`/${id}`, { method: "DELETE" });

// PAGE OWNER: the owner's own entry in the bot off-list
export async function fetchBotStatus() {
  const res = await fetch(`${BASE}/api/page/bot`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load the bot status.");
  return data.data;
}
export async function setBotOff(off) {
  const res = await fetch(`${BASE}/api/page/bot`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ off }) });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Could not change the bot.");
  return data.data;
}

// PAGE OWNER: customers waiting for an expert (the bot handed the conversation over)
async function handoffsFetch(path = "", options = {}) {
  const res = await fetch(`${BASE}/api/page/handoffs${path}`, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Request failed.");
  return data;
}
export const fetchHandoffs = async () => (await handoffsFetch()).data;
export const finishHandoff = async (id) => handoffsFetch(`/${id}`, { method: "DELETE" });

// PAGE OWNER: View products (NO costs)
export async function fetchPageProducts(offset = 0, limit = 20) {
  const url = new URL(`${BASE}/api/page/products`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load products.");
  return data;
}

export async function deletePageProduct(productId) {
  const res = await fetch(`${BASE}/api/page/products/${productId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete product.");
  return data;
}

// PAGE OWNER: edit safe fields on a live product (no LLM/embedding re-run).
// Body accepts any of: price, discount_price, stock, post_link. Product name,
// category, and description are intentionally not editable here because they
// feed the search vectors and enriched_metadata.
export async function updateLiveProductSafeFields(productId, patch) {
  const res = await fetch(`${BASE}/api/page/products/${productId}/price-stock`, {
    method: "PATCH",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update product.");
  return data;
}

// ADMIN: View products WITH costs
export async function fetchAdminProducts(pageId, offset = 0, limit = 20) {
  const url = new URL(`${BASE}/api/admin/pages/${pageId}/products`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load products.");
  return data;
}

// ADMIN: Get cost summary
export async function fetchProductCostSummary(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/products/summary`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load cost summary.");
  return data;
}

// ── Website branding (Admin → Settings → Branding) ──────────────────────
// Public: company details shown on the website (the logo is drawn in code, see BrandLogo).
export async function fetchSiteBranding() {
  const res = await fetch(`${BASE}/api/site/branding`);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load branding.");
  return { company: data.data?.company ?? null };
}

// Company details shown on the website (Admin → Settings → Company details).
// Only the fields sent are changed; an empty string clears one.
export async function saveSiteCompany(values) {
  const res = await adminFetch(`${BASE}/api/admin/site/company`, { method: "PUT", body: JSON.stringify(values) });
  const data = await res.json();
  if (!res.ok || !data.success) {
    const first = data.errors?.[0]?.message || (Array.isArray(data.detail) ? data.detail[0]?.msg : data.detail);
    throw new Error(first || data.message || "Failed to save company details.");
  }
  return data.data;
}

// ── Legal pages (Privacy Policy, Terms of Service) ─────────────────────────
// Until the admin saves their own text, the built-in text is returned
// (`is_default: true`); it carries the company details from Settings.
export async function fetchLegalPage(doc) {
  const res = await fetch(`${BASE}/api/site/legal/${doc}`);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load page.");
  return data.data;
}

// Forget the admin's own text so the built-in Privacy Policy / Terms show again.
export async function resetLegalPage(doc) {
  const res = await adminFetch(`${BASE}/api/admin/site/legal/${doc}`, { method: "DELETE" });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Failed to restore the built-in text.");
  return data.data;
}

export async function saveLegalPage(doc, html) {
  const res = await adminFetch(`${BASE}/api/admin/site/legal/${doc}`, {
    method: "PUT",
    body: JSON.stringify({ html }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Failed to save.");
  return data.data;
}
