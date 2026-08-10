const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  const adminToken = localStorage.getItem("admin_token");
  const pageToken = localStorage.getItem("page_token");
  const token = adminToken || pageToken;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}


export async function adminLogin(email, password) {
  const res = await fetch(`${BASE}/api/auth/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Login failed.");
  return data.data.access_token;
}

export async function fetchAdminMe() {
  const res = await fetch(`${BASE}/api/admin/me`, { headers: authHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  return data.data;
}

export async function fetchPage(pageId) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function fetchPages() {
  const res = await fetch(`${BASE}/api/admin/pages`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data; // { items, pagination }
}

export async function registerPage(payload) {
  const res = await fetch(`${BASE}/api/admin/pages`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to register page.");
  return data.data;
}

export async function connectPageMeta(pageId, payload) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/meta`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to connect Meta.");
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
    list: async ({ offset = 0, limit = 20, search = "", onlyActive = false } = {}) => {
      const params = new URLSearchParams({ offset, limit });
      if (search) params.set("search", search);
      if (onlyActive) params.set("only_active", "true");
      const res = await fetch(`${BASE}${basePath}?${params}`, { headers: authHeaders() });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      const data = await res.json();
      return data.data;
    },
    get: async (id) => {
      const res = await fetch(`${BASE}${basePath}/${id}`, { headers: authHeaders() });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      const data = await res.json();
      return data.data;
    },
    create: async (payload) => {
      const res = await fetch(`${BASE}${basePath}`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || `Failed to create ${singularNoun}.`);
      return data.data;
    },
    update: async (id, payload) => {
      const res = await fetch(`${BASE}${basePath}/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || `Failed to update ${singularNoun}.`);
      return data.data;
    },
    delete: async (id) => {
      const res = await fetch(`${BASE}${basePath}/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (res.status === 401) throw new Error("UNAUTHORIZED");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || `Failed to delete ${singularNoun}.`);
      return data.data;
    },
  };
}

export const serverTierApi  = makeCatalogClient("/api/admin/server-access-tiers", "server access tier");
export const productPackApi = makeCatalogClient("/api/admin/product-packs",       "product pack");
export const messagePackApi = makeCatalogClient("/api/admin/message-packs",       "message pack");

// ── Admin: page account, purchases, costs ────────────────────────────────
async function _adminGet(path) {
  const res = await fetch(`${BASE}${path}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data.data;
}

export const fetchPageAccount   = (pageId) => _adminGet(`/api/admin/pages/${pageId}/account`);
export const fetchPagePurchases = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/api/admin/pages/${pageId}/purchases?offset=${offset}&limit=${limit}`);
export const fetchPageCosts     = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/api/admin/pages/${pageId}/costs?offset=${offset}&limit=${limit}`);
export const fetchPageCostSummary = (pageId) => _adminGet(`/api/admin/pages/${pageId}/costs/summary`);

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

export async function recordPurchase(pageId, payload) {
  const res = await fetch(`${BASE}/api/admin/pages/${pageId}/purchases`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to record purchase.");
  return data.data;
}

// ── Page-owner: login, profile, my account, my costs ────────────────────
export async function pageLogin(page_username, page_password) {
  const res = await fetch(`${BASE}/api/auth/page/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page_username, page_password }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Login failed.");
  return data.data.access_token;
}

function _pageAuthHeaders() {
  const token = localStorage.getItem("page_token");
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export async function pageMe() {
  const res = await fetch(`${BASE}/api/page/me`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load profile.");
  return data.data;
}

export async function checkMetaConnection() {
  const res = await fetch(`${BASE}/api/page/me`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to check Meta status.");
  return data.data?.is_meta_connected ?? false;
}

export async function pageMeAccount() {
  const res = await fetch(`${BASE}/api/page/me/account`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load account.");
  return data.data;
}

export async function pageMeCosts(offset = 0, limit = 50) {
  const res = await fetch(`${BASE}/api/page/me/costs?offset=${offset}&limit=${limit}`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load costs.");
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
  const res = await fetch(`${BASE}/api/page/uploads`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(productData),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to submit product.");
  return data;
}

// PAGE OWNER: List their uploads
export async function fetchPageUploadsList(offset = 0, limit = 20) {
  const url = new URL(`${BASE}/api/page/uploads`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load uploads.");
  return data;
}

// PAGE OWNER: Get single upload details
export async function getPageUploadDetails(uploadId) {
  const res = await fetch(`${BASE}/api/page/uploads/${uploadId}`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load upload details.");
  return data;
}

// PAGE OWNER: Update/edit upload (draft only)
export async function updateProductUpload(uploadId, productData) {
  const res = await fetch(`${BASE}/api/page/uploads/${uploadId}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(productData),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update product.");
  return data;
}

// PAGE OWNER: Submit product for admin review
export async function submitProductForReview(uploadId) {
  const res = await fetch(`${BASE}/api/page/uploads/${uploadId}/submit-for-review`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to submit for review.");
  return data;
}

// PAGE OWNER: Bulk submit products for admin review (background job - non-blocking)
export async function bulkSubmitProductsForReview(uploadIds) {
  const token = localStorage.getItem("page_token");
  const res = await fetch(`${BASE}/api/page/uploads/bulk-submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ upload_ids: uploadIds }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Bulk submission failed.");
  return data;
}

// PAGE OWNER: Delete upload (draft or rejected only)
export async function deleteProductUpload(uploadId) {
  const res = await fetch(`${BASE}/api/page/uploads/${uploadId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete upload.");
  return data;
}

// PAGE OWNER: Bulk upload via CSV
export async function uploadProductsCSV(file) {
  const formData = new FormData();
  formData.append("file", file);
  const token = localStorage.getItem("page_token");
  const res = await fetch(`${BASE}/api/page/uploads/csv`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to upload CSV.");
  return data;
}

// ADMIN: List pending uploads
export async function fetchPendingUploads(offset = 0, limit = 20) {
  const url = new URL(`${BASE}/api/admin/product-uploads/pending`);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load pending uploads.");
  return data;
}

// ADMIN: Get upload details
export async function getUploadDetails(uploadId) {
  const res = await fetch(`${BASE}/api/admin/product-uploads/${uploadId}`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load upload details.");
  return data;
}

// ADMIN: Approve upload
export async function approveUpload(uploadId, payload = {}) {
  const res = await fetch(`${BASE}/api/admin/product-uploads/${uploadId}/approve`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ admin_notes: payload.admin_notes || null, ...payload }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to approve upload.");
  return data;
}

// ADMIN: Reject upload
export async function rejectUpload(uploadId, payload = {}) {
  const res = await fetch(`${BASE}/api/admin/product-uploads/${uploadId}/reject`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to reject upload.");
  return data;
}

// ADMIN: Bulk approve uploads (background job with intelligent batching)
export async function bulkApproveUploads(uploadIds) {
  const res = await fetch(`${BASE}/api/admin/product-uploads/bulk-approve`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ upload_ids: uploadIds }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Bulk approval failed.");
  return data;
}

// Stream job progress via SSE (page owner)
export function pollPageJobProgress(jobId, onUpdate, onComplete, onError) {
  const token = localStorage.getItem("page_token");
  const url = new URL(`${BASE}/api/page/jobs/${jobId}`);
  if (token) {
    url.searchParams.set("token", token);
  }

  console.log("[POLL PAGE] Starting for job", jobId);

  let isRunning = true;
  const pollInterval = setInterval(async () => {
    if (!isRunning) return;

    try {
      const res = await fetch(url.toString(), { headers: authHeaders() });
      if (!res.ok) {
        console.error("[POLL PAGE] HTTP error:", res.status);
        isRunning = false;
        clearInterval(pollInterval);
        onError?.(`HTTP ${res.status}`);
        return;
      }

      const data = await res.json();
      console.log("[POLL PAGE] Received:", {
        processed: data.processed_items,
        failed: data.failed_items,
        status: data.status
      });

      if (onUpdate) onUpdate(data);

      if (data.status === "completed" || data.status === "failed") {
        console.log("[POLL PAGE] Job finished:", data.status);
        isRunning = false;
        clearInterval(pollInterval);
        if (onComplete) onComplete(data);
      }
    } catch (err) {
      console.error("[POLL PAGE] Error:", err);
      isRunning = false;
      clearInterval(pollInterval);
      if (onError) onError(err.message);
    }
  }, 2000);

  return () => {
    console.log("[POLL PAGE] Stopping");
    isRunning = false;
    clearInterval(pollInterval);
  };
}

// Stream job progress via SSE (admin)
export function pollAdminJobProgress(jobId, onUpdate, onComplete, onError) {
  const token = localStorage.getItem("admin_token");
  const url = new URL(`${BASE}/api/admin/jobs/${jobId}`);
  if (token) {
    url.searchParams.set("token", token);
  }

  console.log("[POLL ADMIN] Starting for job", jobId);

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
        isRunning = false;
        clearInterval(pollInterval);
        if (onComplete) onComplete(data);
      }
    } catch (err) {
      console.error("[POLL ADMIN] Error:", err);
      isRunning = false;
      clearInterval(pollInterval);
      if (onError) onError(err.message);
    }
  }, 2000);

  return () => {
    console.log("[POLL ADMIN] Stopping");
    isRunning = false;
    clearInterval(pollInterval);
  };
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
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to save business profile.");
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
