import { _staff } from "./core";

// The Notifications API is the same for the super admin and a manager; only the base path differs.
function notificationsApi(path) {
  const qs = (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "" && v !== false) q.set(k, String(v)); });
    const s = q.toString();
    return s ? `?${s}` : "";
  };
  return {
    path,
    list: (params) => _staff(`${path}${qs(params)}`),
    summary: () => _staff(`${path}/summary`),
    markRead: (ids) => _staff(`${path}/read`, { method: "POST", body: ids === "all" ? { all: true } : { ids } }),
    deleteMany: (ids) => _staff(`${path}/delete`, { method: "POST", body: { ids } }),
    deleteOne: (id) => _staff(`${path}/${id}`, { method: "DELETE" }),
    clear: () => _staff(path, { method: "DELETE" }),
    ticket: () => _staff(`${path}/stream-ticket`, { method: "POST" }),
  };
}

export const adminNotifications = notificationsApi("/api/admin/notifications");
export const managerNotifications = notificationsApi("/api/manager/notifications");
