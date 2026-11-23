import { logInfo, logWarn } from "../logger";
import { BASE, _apiFetch, _downloadInvoicePdf, _pageAuthHeaders, _pageJson, authHeaders, authedFetch } from "./core";

export const downloadMyInvoicePdf = (purchaseId) =>
  _downloadInvoicePdf(
    `${BASE}/api/page/purchases/${purchaseId}/invoice.pdf`,
    "page",
  );

export async function pageMe() {
  const res = await authedFetch(`${BASE}/api/page/me`, {}, "page");
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load profile.");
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

// PAGE OWNER: order actions — approve / cancel / mark-payment-correction
export async function approveOrder(orderId) {
  const res = await fetch(`${BASE}/api/page/orders/${orderId}/approve`, {
    method: "POST", headers: _pageAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Approve failed.");
  return data.data;
}

// Cancel a part that is not approved yet: its stock goes back; it moves to the sheet at the daily export.
export async function cancelOrder(orderId) {
  const res = await authedFetch(`${BASE}/api/page/orders/${orderId}/cancel`, { method: "POST" }, "page");
  return _pageJson(res, "Cancel failed.");
}

// PAGE OWNER: Google Sheet for order records (connect, open, fetch unconfirmed orders and preorders back)
export async function fetchOrderSheet() {
  const res = await authedFetch(`${BASE}/api/page/google`, {}, "page");
  return _pageJson(res, "Could not load the Google Sheet status.");
}

export async function getOrderSheetConnectUrl() {
  const res = await authedFetch(`${BASE}/api/page/google/connect`, {}, "page");
  return (await _pageJson(res, "Could not start the Google connection.")).url;
}

export async function disconnectOrderSheet() {
  const res = await authedFetch(`${BASE}/api/page/google`, { method: "DELETE" }, "page");
  return _pageJson(res, "Could not disconnect Google Sheet.");
}

export async function clearConfirmedFromSheet() {
  const res = await authedFetch(`${BASE}/api/page/google/clear-confirmed`, { method: "POST" }, "page");
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Could not clean your Google Sheet.");
  return { ...data.data, message: data.message };
}

export async function fetchOrdersFromSheet() {
  const res = await authedFetch(`${BASE}/api/page/orders/fetch-from-sheet`, { method: "POST" }, "page");
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Could not fetch from your Google Sheet.");
  return { ...data.data, message: data.message };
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

// PAGE OWNER: Save a whole product (name, shared fields, variants) — productId is any variant row of it
export async function saveProductGroup(productId, body) {
  const { res, data } = await _apiFetch(`saveProductGroup ${productId}`, `${BASE}/api/page/uploads/${productId}/group`, {
    method: "PUT", headers: authHeaders(), body: JSON.stringify(body),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to save the product.");
  return data;
}

// PAGE OWNER: Delete a whole product (every variant not live or being processed)
export async function deleteProductGroup(productId) {
  const { res, data } = await _apiFetch(`deleteProductGroup ${productId}`, `${BASE}/api/page/uploads/${productId}/group`, {
    method: "DELETE", headers: authHeaders(),
  });
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete the product.");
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

// PAGE OWNER: the live Messages screen (the last 24 hours of customers who wrote to the Page)
async function _inbox(path, options = {}) {
  const res = await fetch(`${BASE}/api/page/inbox${path}`, { headers: authHeaders(), ...options });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Messages could not be loaded.");
  return data.data;
}
export const fetchInbox = () => _inbox("");
export const fetchInboxChat = (psid) => _inbox(`/${encodeURIComponent(psid)}`);
export const sendInboxReply = (psid, text) =>
  _inbox(`/${encodeURIComponent(psid)}/reply`, { method: "POST", body: JSON.stringify({ text }) });
// Messenger signals (best effort, existing pages_messaging): the customer sees "typing…" / their messages as seen.
export const sendInboxTyping = (psid, on) =>
  _inbox(`/${encodeURIComponent(psid)}/typing`, { method: "POST", body: JSON.stringify({ on }) });
export const markInboxSeen = (psid) => _inbox(`/${encodeURIComponent(psid)}/seen`, { method: "POST" });
// The rules on a customer: "slow" (Slow replies), "stop" (Stop replies), "waiting" (Waiting for you, off only).
export const setInboxRule = (psid, key, on) =>
  _inbox(`/${encodeURIComponent(psid)}/rules/${key}`, { method: "POST", body: JSON.stringify({ on }) });
export const deleteInboxChat = (psid) => _inbox(`/${encodeURIComponent(psid)}`, { method: "DELETE" });

// The shop home: one short summary of Products, Orders, Messages and notifications.
export async function fetchShopDashboard() {
  const res = await authedFetch(`${BASE}/api/page/dashboard`, {}, "page");
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Could not load the dashboard.");
  return data.data;
}

// PAGE OWNER: the shop's review of Nuronixis (one per Page; every change waits for approval again)
export async function fetchMyReview() {
  return _pageJson(await authedFetch(`${BASE}/api/page/review`, {}, "page"), "Could not load your review.");
}

export async function saveMyReview({ stars, text }) {
  const res = await authedFetch(`${BASE}/api/page/review`, { method: "PUT", body: JSON.stringify({ stars, text }) }, "page");
  return _pageJson(res, "Could not save your review.");
}

export async function uploadMyReviewPhoto(file) {
  const body = new FormData();
  body.append("file", file);
  const res = await authedFetch(`${BASE}/api/page/review/photo`, { method: "POST", body }, "page");
  return _pageJson(res, "Could not save the photo.");
}

export async function removeMyReviewPhoto() {
  return _pageJson(await authedFetch(`${BASE}/api/page/review/photo`, { method: "DELETE" }, "page"), "Could not remove the photo.");
}

// PAGE OWNER: the welcome offer card (null unless switched on and the shop is in its first 14 days)
export async function fetchMyWelcomeOffer() {
  return _pageJson(await authedFetch(`${BASE}/api/page/welcome-offer`, {}, "page"), "Could not load the offer.");
}

// PAGE OWNER: the shop's day with Nuronixis, out of 90 (the dashboard journey card)
export async function fetchMyJourney() {
  return _pageJson(await authedFetch(`${BASE}/api/page/journey`, {}, "page"), "Could not load your journey.");
}
