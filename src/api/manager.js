import { _staff } from "./core";

// manager panel
export const managerMe = () => _staff("/api/manager/me");
export const managerUpdateMe = (body) => _staff("/api/manager/me", { method: "PUT", body });
export const managerChangePassword = (body) => _staff("/api/manager/me/password", { method: "POST", body });
export const managerRegisterPage = (body) => _staff("/api/manager/pages", { method: "POST", body });
export const managerPage = (id) => _staff(`/api/manager/pages/${id}`);
export const managerSetPageBot = (id, off) => _staff(`/api/manager/pages/${id}/bot`, { method: "PUT", body: { off } });
export const managerPageConnection = (id) => _staff(`/api/manager/pages/${id}/connection`);
export const managerPageMetaData = (id) => _staff(`/api/manager/pages/${id}/meta-data`);
export const managerRefreshPageSubscription = (id) => _staff(`/api/manager/pages/${id}/meta-data/refresh-subscription`, { method: "POST" });
export const managerPackages = () => _staff("/api/manager/packages");
export const managerCancelRequest = (id) => _staff(`/api/manager/requests/${id}`, { method: "DELETE" });
export const managerSendRequest = (pageId, kind, data) => _staff(`/api/manager/pages/${pageId}/requests`, { method: "POST", body: { kind, data } });
