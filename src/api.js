const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  const token = localStorage.getItem("admin_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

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

export async function fetchSubscriptions({ status, offset = 0, limit = 500 } = {}) {
  const params = new URLSearchParams({ offset, limit });
  if (status) params.set("status", status);
  const res = await fetch(`${BASE}/admin/subscriptions?${params}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function enablePageLlm(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/llm/on`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to enable LLM.");
  return data.data;
}

export async function disablePageLlm(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/llm/off`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to disable LLM.");
  return data.data;
}

export async function fetchPageTokenInfo(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/token-info`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to fetch token info.");
  return data.data;
}

export async function fetchPageSubscriptions(pageId) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/subscriptions`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function createSubscription(pageId, payload) {
  const res = await fetch(`${BASE}/admin/pages/${pageId}/subscriptions`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) {
    const msg = typeof data.message === "object" ? data.message.message : data.message;
    throw new Error(msg || "Failed to create subscription.");
  }
  return data.data;
}

export async function cancelSubscription(subId) {
  const res = await fetch(`${BASE}/admin/subscriptions/${subId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to cancel subscription.");
  return data.data;
}

export async function adjustSubscriptionDays(subId, adjustmentDays, note) {
  const body = { adjustment_days: adjustmentDays };
  if (note) body.note = note;
  const res = await fetch(`${BASE}/admin/subscriptions/${subId}/days`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to adjust days.");
  return data.data;
}

export async function updateSubscriptionPayment(subId, payload) {
  const res = await fetch(`${BASE}/admin/subscriptions/${subId}/payment`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update payment.");
  return data.data;
}

export async function fetchPlan(planId) {
  const res = await fetch(`${BASE}/admin/plans/${planId}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data;
}

export async function fetchPlans({ offset = 0, limit = 20, search = "", onlyActive = false } = {}) {
  const params = new URLSearchParams({ offset, limit });
  if (search) params.set("search", search);
  if (onlyActive) params.set("only_active", "true");
  const res = await fetch(`${BASE}/admin/plans?${params}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  return data.data; // { items, pagination: { count, offset, limit, has_next } }
}

export async function createPlan(payload) {
  const res = await fetch(`${BASE}/admin/plans`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to create plan.");
  return data.data;
}

export async function updatePlan(planId, payload) {
  const res = await fetch(`${BASE}/admin/plans/${planId}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to update plan.");
  return data.data;
}

export async function deactivatePlan(planId) {
  const res = await fetch(`${BASE}/admin/plans/${planId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to deactivate plan.");
  return data.data;
}

export async function deletePlanHard(planId) {
  const res = await fetch(`${BASE}/admin/plans/${planId}/hard`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to delete plan.");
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
