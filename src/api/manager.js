import { _staff } from "./core";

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
export const managerCancelRequest = (id) => _staff(`/api/manager/requests/${id}`, { method: "DELETE" });
export const managerSendRequest = (pageId, kind, data) => _staff(`/api/manager/pages/${pageId}/requests`, { method: "POST", body: { kind, data } });
export const fetchManagerNotifications = () => _staff("/api/manager/notifications");
export const deleteManagerNotification = (id) => _staff(`/api/manager/notifications/${id}`, { method: "DELETE" });
export const clearManagerNotifications = () => _staff("/api/manager/notifications", { method: "DELETE" });
export const issueManagerNotificationsTicket = () => _staff("/api/manager/notifications/stream-ticket", { method: "POST" });
