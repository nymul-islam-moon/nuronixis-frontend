// Shared facts used by the public pages. The company details (name, address, email…)
// come from the server (useBranding); SUPPORT_PAGE_URL is only the loading fallback.
// Keep MESSAGE_RETENTION_DAYS in sync with the backend's MESSAGE_RETENTION_DAYS.
export const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";
export const SUPPORT_PAGE_URL = "https://www.facebook.com/profile.php?id=61595458403534";
export const MESSAGE_RETENTION_DAYS = 7;
