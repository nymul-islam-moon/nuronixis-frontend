import { BASE, _adminGet, _apiFetch, safeFetch } from "./core";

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
// Pages an access token can be bound to.
export const fetchTokenPages = () => _adminGet("/api/ops/tester/pages?limit=25");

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

// Public: the demo sign-ins of the /meta-review guide (no password; the page is linked from nowhere).
export async function fetchMetaReviewLogins() {
  const res = await fetch(`${BASE}/api/site/meta-review`);
  const data = await res.json().catch(() => ({}));
  if (res.status === 429) throw new Error("Too many requests. Please wait a few minutes and reload.");
  if (!res.ok || !data.success) throw new Error("This guide is not available right now. Please reload.");
  return data.data;
}

// Public: status of a Meta data-deletion request (shown on /data-deletion?code=).

export async function getDataDeletionStatus(code) {
  const res = await fetch(`${BASE}/api/meta/data-deletion-status?code=${encodeURIComponent(code)}`);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Unknown confirmation code.");
  return data.data;
}

// ── Website branding (Admin → Settings → Branding) ──────────────────────
// Public: company details shown on the website (the logo is drawn in code, see BrandLogo).
export async function fetchSiteBranding() {
  const res = await fetch(`${BASE}/api/site/branding`);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "Failed to load branding.");
  return { company: data.data?.company ?? null };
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
// The home page's managed content: the FAQ (both languages).
export async function fetchHomeContent() {
  const { res, data } = await _apiFetch("home content", `${BASE}/api/site/home`);
  if (!res.ok || !data?.success) throw new Error(data?.message || "Failed to load the home page content.");
  return data.data;
}
