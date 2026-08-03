const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  const token = localStorage.getItem("admin_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ── Migration stubs ────────────────────────────────────────────────────────
// The old bundled `plans` + `subscriptions` model has been replaced by the
// three-SKU catalog (server_access_tiers + product_packs + message_packs) plus
// the future page_accounts / purchases tables. Old UI panels that used these
// APIs are dead code until the page-account admin UI lands.
function _movedToPageAccounts() {
  throw new Error(
    "This action has been moved to the new page-accounts + purchases model — " +
    "see master plan section 12. Frontend for merchant account management is being rebuilt."
  );
}
export const enablePageLlm            = _movedToPageAccounts;
export const disablePageLlm           = _movedToPageAccounts;
export const fetchPageSubscriptions   = _movedToPageAccounts;
export const createSubscription       = _movedToPageAccounts;
export const cancelSubscription       = _movedToPageAccounts;
export const adjustSubscriptionDays   = _movedToPageAccounts;
export const updateSubscriptionPayment = _movedToPageAccounts;
export const fetchPlans               = _movedToPageAccounts;

export async function adminLogin(email, password) {
  const res = await fetch(`${BASE}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Login failed.");
  return data.data.access_token;
}

export async function fetchAdminMe() {
  const res = await fetch(`${BASE}/admin/me`, { headers: authHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  return data.data;
}

export async function fetchCustomer(customerId) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function fetchCustomers({ offset = 0, limit = 20, search = "" } = {}) {
  const params = new URLSearchParams({ offset, limit });
  if (search) params.set("search", search);
  const res = await fetch(`${BASE}/admin/customers?${params}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data; // { items, pagination: { count, offset, limit, has_next } }
}

export async function fetchCustomerCounts() {
  const res = await fetch(`${BASE}/admin/customers?counts_only=true`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function fetchPage(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function fetchPages() {
  const res = await fetch(`${BASE}/admin/pages`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data; // { items, pagination }
}

export async function registerPage(customerId, payload) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}/pages`, {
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
  const res = await fetch(`${BASE}/admin/pages/${pageId}/meta`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to connect Meta.");
  return data.data;
}

export async function activatePage(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/activate`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to activate page.");
  return data.data;
}

export async function deactivatePage(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/deactivate`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to deactivate page.");
  return data.data;
}

export async function deletePage(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete page.");
  return data.data;
}

export async function fetchAllSubscriptions() {
  const res = await fetch(`${BASE}/admin/subscriptions?limit=500`, {
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function fetchPageTokenInfo(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/token-info`, { headers: authHeaders() });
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

export const serverTierApi  = makeCatalogClient("/admin/server-access-tiers", "server access tier");
export const productPackApi = makeCatalogClient("/admin/product-packs",       "product pack");
export const messagePackApi = makeCatalogClient("/admin/message-packs",       "message pack");

// ── Admin: page account, purchases, costs ────────────────────────────────
async function _adminGet(path) {
  const res = await fetch(`${BASE}${path}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data.data;
}

export const fetchPageAccount   = (pageId) => _adminGet(`/admin/pages/${pageId}/account`);
export const fetchPagePurchases = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/admin/pages/${pageId}/purchases?offset=${offset}&limit=${limit}`);
export const fetchPageCosts     = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/admin/pages/${pageId}/costs?offset=${offset}&limit=${limit}`);
export const fetchPageCostSummary = (pageId) => _adminGet(`/admin/pages/${pageId}/costs/summary`);

// Failed product uploads (admin)
export const fetchFailedProducts = (pageId, offset = 0, limit = 50) =>
  _adminGet(`/admin/pages/${pageId}/failed-products?offset=${offset}&limit=${limit}`);

export async function deleteFailedProduct(pageId, fpId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/failed-products/${fpId}`, {
    method: "DELETE", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete row.");
  return data.data;
}

export async function clearFailedProducts(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/failed-products`, {
    method: "DELETE", headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to clear.");
  return data.data;
}

export async function recordPurchase(pageId, payload) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/purchases`, {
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
  const res = await fetch(`${BASE}/page/login`, {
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
  const res = await fetch(`${BASE}/page/me`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load profile.");
  return data.data;
}

export async function pageMeAccount() {
  const res = await fetch(`${BASE}/page/me/account`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load account.");
  return data.data;
}

export async function pageMeCosts(offset = 0, limit = 50) {
  const res = await fetch(`${BASE}/page/me/costs?offset=${offset}&limit=${limit}`, { headers: _pageAuthHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load costs.");
  return data.data;
}

export async function createCustomer(payload) {
  const res = await fetch(`${BASE}/admin/customers`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to create customer.");
  return data.data;
}

export async function updateCustomer(customerId, payload) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update customer.");
  return data.data;
}

export async function activateCustomer(customerId) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}/activate`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to activate customer.");
  return data.data;
}

export async function deactivateCustomer(customerId) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}/deactivate`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to deactivate customer.");
  return data.data;
}

export async function resetCustomerPassword(customerId) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}/reset-password`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to reset password.");
  return { customer: data.data.customer, new_password: data.data.new_password };
}

export async function deleteCustomer(customerId) {
  const res = await fetch(`${BASE}/admin/customers/${customerId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete customer.");
  return data.data;
}

// ── Products ──────────────────────────────────────────────────────────────────

export async function uploadProductsCSV(pageId, file) {
  const token = localStorage.getItem("admin_token");
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE}/admin/pages/${pageId}/products/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok) {
    // Row-level validation errors: { valid: false, errors: [...] }
    if (data.errors) throw Object.assign(new Error("Validation failed."), { validation: data });
    // Column / parse errors: { detail: "..." }
    throw new Error(data.detail || data.message || "Upload failed.");
  }
  if (!data.success) throw new Error(data.message || "Upload failed.");
  return data.data;
}

export async function fetchUploadStatus(jobId) {
  const res = await fetch(`${BASE}/admin/upload-status/${jobId}`, {
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to fetch upload status.");
  return data.data;
}

// ── Adaptive multi-vector pipeline (admin) ─────────────────────────────────

export async function fetchAdaptiveOverview(customerId) {
  const url = new URL(`${BASE}/admin/adaptive/overview`);
  if (customerId) url.searchParams.set("customer_id", customerId);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load adaptive overview.");
  return data.data;
}

export async function fetchAdaptiveProducts({ customerId, status, tier, offset = 0, limit = 50 } = {}) {
  const url = new URL(`${BASE}/admin/adaptive/products`);
  if (customerId) url.searchParams.set("customer_id", customerId);
  if (status)     url.searchParams.set("status", status);
  if (tier)       url.searchParams.set("tier", tier);
  url.searchParams.set("offset", offset);
  url.searchParams.set("limit", limit);
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load adaptive products.");
  return data.data;
}

export async function reprocessAdaptiveProducts(payload) {
  const res = await fetch(`${BASE}/admin/adaptive/reprocess`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload || {}),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Reprocess failed.");
  return data.data;
}

export async function clearAdaptiveQueryCache() {
  const res = await fetch(`${BASE}/admin/adaptive/query-cache/clear`, {
    method: "POST",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to clear query cache.");
  return data.data;
}
