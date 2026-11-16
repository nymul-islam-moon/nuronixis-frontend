import { queryClient } from "../lib/queryClient";
import { logoutRequest } from "../api";

export function clearAllCache() {
  // Clear all localStorage
  localStorage.clear();

  // Clear sessionStorage
  sessionStorage.clear();

  // Clear all service workers if they exist
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    });
  }

  // Clear IndexedDB
  if (window.indexedDB) {
    const dbs = ["react-query", "app-cache"];
    dbs.forEach((dbName) => {
      const req = indexedDB.deleteDatabase(dbName);
      req.onsuccess = () => console.log(`Cleared IndexedDB: ${dbName}`);
    });
  }
}

export function clearAuthState() {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_refresh_token");
  localStorage.removeItem("admin_name");
  localStorage.removeItem("admin_email");
  localStorage.removeItem("admin_role");
  localStorage.removeItem("page_token");
  localStorage.removeItem("page_refresh_token");
  localStorage.removeItem("page_username");
  localStorage.removeItem("page_name");
  localStorage.removeItem("page_business_complete");
}

// N7 — full sign-out: revoke the refresh token server-side, drop every cached
// query (so the next account to log in on this browser never sees this one's
// data), clear stored credentials. Returns the route to land on: the public
// home page, for both the admin and the page-owner panel.
export function logoutSession() {
  logoutRequest(localStorage.getItem("admin_refresh_token"));
  logoutRequest(localStorage.getItem("page_refresh_token"));
  queryClient.clear();
  clearAuthState();
  return "/";
}

