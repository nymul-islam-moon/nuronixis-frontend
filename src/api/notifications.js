import { BASE, _staff, authedFetch } from "./core";

// Page owner calls carry the Page's token (with its own refresh), like the rest of the Page panel.
async function _pageCall(path, { method = "GET", body } = {}) {
  const res = await authedFetch(`${BASE}${path}`, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }, "page");
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || !data?.success) {
    const first = Array.isArray(data?.detail) ? data.detail[0]?.msg : data?.detail;
    throw new Error(data?.message || first || "Request failed.");
  }
  return data.data;
}

// The Notifications API is the same for the super admin, a manager and a Page owner; only the base path (and,
// for the Page owner, the token) differs.
function notificationsApi(path, call = _staff) {
  const qs = (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "" && v !== false) q.set(k, String(v)); });
    const s = q.toString();
    return s ? `?${s}` : "";
  };
  return {
    path,
    list: (params) => call(`${path}${qs(params)}`),
    summary: () => call(`${path}/summary`),
    markRead: (ids) => call(`${path}/read`, { method: "POST", body: ids === "all" ? { all: true } : { ids } }),
    deleteMany: (ids) => call(`${path}/delete`, { method: "POST", body: { ids } }),
    deleteOne: (id) => call(`${path}/${id}`, { method: "DELETE" }),
    clear: () => call(path, { method: "DELETE" }),
    ticket: () => call(`${path}/stream-ticket`, { method: "POST" }),
  };
}

export const adminNotifications = notificationsApi("/api/admin/notifications");
export const managerNotifications = notificationsApi("/api/manager/notifications");
export const pageNotifications = notificationsApi("/api/page/notifications", _pageCall);
