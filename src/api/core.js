import { logInfo, logWarn, logError } from "../logger";
export const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

// Wrap fetch errors with helpful messages
export async function safeFetch(url, options = {}) {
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

export function authHeaders() {
  const adminToken = localStorage.getItem("admin_token");
  const pageToken = localStorage.getItem("page_token");
  const token = adminToken || pageToken;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Central fetch wrapper — logs every request + response to Docker (via backend /api/log/frontend).
export async function _apiFetch(label, url, options = {}) {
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

// ─── SKU catalogs ─────────────────────────────────────────────────────────
// Three admin-managed pricing catalogs — see master plan section 11.

export function makeCatalogClient(basePath, singularNoun) {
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

// ── Admin: page account, purchases, costs ────────────────────────────────
export async function _adminGet(path) {
  const { res, data } = await _apiFetch(`GET ${path}`, `${BASE}${path}`, { headers: authHeaders() });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data.data;
}

// ── System Monitor (N50) ──────────────────────────────────────────────────
// The System Monitor (/api/ops/*) needs the admin JWT. Access tokens (nxops_…)
// from the Tokens tab are for the Bot Tester only (/api/ops/tester/*).
export async function _adminSend(method, path, body) {
  const url = `${BASE}${path}`;
  const { res, data } = await _apiFetch(`${method} ${path}`, url, {
    method, headers: authHeaders(), ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok || !data?.success) throw new Error(data?.errors?.[0]?.message || data?.message || "Request failed.");
  return data;
}

// S6.M5 — download an invoice PDF blob and trigger a browser save-as.
// Shared helper for both admin + page-owner surfaces. `tokenKind` picks
// which localStorage token gets sent as the Bearer header.
export async function _downloadInvoicePdf(url, tokenKind /* "admin" | "page" */) {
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
export async function adminFetch(url, opts = {}) {
  return authedFetch(url, opts, "admin");
}

// S10 — single-flight token refresh.
// The backend rotates refresh tokens: the first /refresh revokes the token it
// was given. When several requests hit 401 at once (dashboards fire 3-5
// queries together), each one used to refresh with the SAME token, so all but
// the first were rejected and the user was logged out. Now every caller in
// this tab awaits one shared refresh, and tabs take turns through the Web
// Locks API; a tab that waited re-reads localStorage and skips the network
// call if another tab already rotated the pair.
export const _refreshInFlight = {};

export function _tokenKeys(tokenKind) {
  return tokenKind === "page"
    ? { accessKey: "page_token", refreshKey: "page_refresh_token" }
    : { accessKey: "admin_token", refreshKey: "admin_refresh_token" };
}

export function _refreshOnce(tokenKind) {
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

export function _pageAuthHeaders() {
  const token = localStorage.getItem("page_token");
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

// ── Connect Facebook Page (Facebook Login for Business) ─────────────────
export async function _pageJson(res, fallback) {
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || fallback);
  return data.data;
}

// ── Manager accounts ───────────────────────────────────────────────────────
// One helper for both sides (a manager's own panel and the super admin's Managers screens): admin token,
// JSON in and out, the server's message as the error.
export async function _staff(path, { method = "GET", body } = {}) {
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
export async function _deletionDecision(id, action, body) {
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

// S9 — job progress over SSE with a one-time stream ticket.
// EventSource cannot send an Authorization header, so the stream used to carry
// the access JWT in its URL (where proxies log it). Now the Bearer token is
// traded for a 60-second, single-use ticket first. If the backend doesn't
// have the ticket endpoint yet (older deploy), fall back to the old ?token=
// URL so the two repos can be deployed in either order.
export const _STREAM_FALLBACK_POLL_MS = 2000;

export async function _jobStreamUrl(kind, jobId) {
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

export function _streamJobProgress(kind, jobId, onUpdate, onComplete, onError) {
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
export function pollPageJobProgressInternal(jobId, onUpdate, onComplete, onError, intervalMs = 500, captureInterval = null) {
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
export function pollAdminJobProgressInternal(jobId, onUpdate, onComplete, onError, intervalMs = 500, captureInterval = null) {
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

// PAGE OWNER: flag customers who keep placing fake orders. A flag silences the bot for that
// customer on this Page for the chosen days; nothing is shared with other Pages.
export async function flagsFetch(path, options = {}) {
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

// PAGE OWNER: customers waiting for an expert (the bot handed the conversation over)
export async function handoffsFetch(path = "", options = {}) {
  const res = await fetch(`${BASE}/api/page/handoffs${path}`, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || data.detail || "Request failed.");
  return data;
}
export const fetchHandoffs = async () => (await handoffsFetch()).data;
export const finishHandoff = async (id) => handoffsFetch(`/${id}`, { method: "DELETE" });