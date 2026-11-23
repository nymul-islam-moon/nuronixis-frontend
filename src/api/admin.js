import { APP_NAME, BASE, _adminGet, _adminSend, _apiFetch, _downloadInvoicePdf, _staff, adminFetch, authHeaders, authedFetch, makeCatalogClient } from "./core";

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

export const bundlePackApi = makeCatalogClient("/api/admin/bundle-packs", "bundle pack");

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

// ── Admin: schedulers (Console → System → Schedulers) and the Customers Google Sheet ──
export const fetchSchedulers = () => _staff("/api/admin/schedulers");
export const updateScheduler = (key, body) => _staff(`/api/admin/schedulers/${key}`, { method: "PUT", body });
export const runScheduler = (key) => _staff(`/api/admin/schedulers/${key}/run`, { method: "POST" });
export const fetchCustomersSheet = () => _staff("/api/admin/google");
export const getCustomersSheetConnectUrl = async () => (await _staff("/api/admin/google/connect")).url;
export const disconnectCustomersSheet = () => _staff("/api/admin/google", { method: "DELETE" });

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

export const downloadAdminInvoicePdf = (pageId, purchaseId) =>
  _downloadInvoicePdf(
    `${BASE}/api/admin/pages/${pageId}/purchases/${purchaseId}/invoice.pdf`,
    "admin",
  );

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

// What Meta itself says about the Page, read live; and the real subscribe call followed by the same read.
export async function fetchPageMetaData(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/meta-data`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Could not read the Meta data.");
  return data.data;
}
export async function refreshPageSubscription(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/meta-data/refresh-subscription`, { method: "POST", headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Could not refresh the subscription.");
  return data.data;
}

// super admin: managers and their requests
export const fetchManagers = () => _staff("/api/admin/managers");
export const createManager = (body) => _staff("/api/admin/managers", { method: "POST", body });
export const updateManager = (id, body) => _staff(`/api/admin/managers/${id}`, { method: "PUT", body });
export const resetManagerPassword = (id) => _staff(`/api/admin/managers/${id}/reset-password`, { method: "POST" });
export const deleteManager = (id) => _staff(`/api/admin/managers/${id}`, { method: "DELETE" });
// AI API keys, health and errors (super admin)
export const fetchAiKeys = () => _staff("/api/admin/ai-api");
export const createAiKey = (body) => _staff("/api/admin/ai-api", { method: "POST", body });
export const updateAiKey = (id, body) => _staff(`/api/admin/ai-api/${id}`, { method: "PUT", body });
export const checkAiKey = (id) => _staff(`/api/admin/ai-api/${id}/check`, { method: "POST" });
export const activateAiKey = (id) => _staff(`/api/admin/ai-api/${id}/activate`, { method: "POST" });
export const deactivateAiKey = (id) => _staff(`/api/admin/ai-api/${id}/deactivate`, { method: "POST" });
export const deleteAiKey = (id) => _staff(`/api/admin/ai-api/${id}`, { method: "DELETE" });
export const fetchAiHealth = () => _staff("/api/admin/ai-api/health");
export const fetchAiErrors = () => _staff("/api/admin/ai-api/errors");
export const clearAiErrors = () => _staff("/api/admin/ai-api/errors", { method: "DELETE" });
// variants: attribute names (admin)
export const fetchAttributes = () => _staff("/api/admin/attributes");
export const createAttribute = (body) => _staff("/api/admin/attributes", { method: "POST", body });
export const updateAttribute = (id, body) => _staff(`/api/admin/attributes/${id}`, { method: "PUT", body });
export const deleteAttribute = (id) => _staff(`/api/admin/attributes/${id}`, { method: "DELETE" });

export const reassignPageManager = (pageId, managerId) => _staff(`/api/admin/pages/${pageId}/manager`, { method: "PUT", body: { manager_id: managerId || null } });
export const fetchManagerRequests = (status) => _staff(`/api/admin/manager-requests${status ? `?status=${status}` : ""}`);
export const approveManagerRequest = (id) => _staff(`/api/admin/manager-requests/${id}/approve`, { method: "POST" });
export const rejectManagerRequest = (id, note) => _staff(`/api/admin/manager-requests/${id}/reject`, { method: "POST", body: { note: note || null } });

// Admin: the owners' deletion requests, and the decision on each.
export const fetchDeletionRequests = () => _adminGet("/api/admin/deletion-requests");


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
// Home page content (Admin → Settings → Home page): the FAQ.
export const siteFaqApi = {
  list: () => _adminGet("/api/admin/site/faqs"),
  create: (body) => _adminSend("POST", "/api/admin/site/faqs", body).then((d) => d.data),
  update: (id, body) => _adminSend("PUT", `/api/admin/site/faqs/${id}`, body).then((d) => d.data),
  remove: (id) => _adminSend("DELETE", `/api/admin/site/faqs/${id}`),
  reorder: (ids) => _adminSend("POST", "/api/admin/site/faqs/order", { ids }).then((d) => d.data),
};

// Admin → Settings → Home page → Reviews: shop owners' reviews, the home page switch, publish/hide, spelling fixes.
export const siteReviewApi = {
  list: () => _adminGet("/api/admin/site/reviews"),
  setEnabled: (enabled) => _adminSend("PUT", "/api/admin/site/reviews/switch", { enabled }).then((d) => d.data),
  fixText: (id, text) => _adminSend("PUT", `/api/admin/site/reviews/${id}`, { text }).then((d) => d.data),
  setStatus: (id, status) => _adminSend("POST", `/api/admin/site/reviews/${id}/status`, { status }).then((d) => d.data),
  remove: (id) => _adminSend("DELETE", `/api/admin/site/reviews/${id}`),
};

// Admin → Settings → Home page → Offer: the welcome offer line (English and Bangla) and its switch.
export const siteOfferApi = {
  get: () => _adminGet("/api/admin/site/offer"),
  save: (body) => _adminSend("PUT", "/api/admin/site/offer", body).then((d) => d.data),
};
