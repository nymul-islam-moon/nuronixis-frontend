// Shared facts used by the public pages. The company details (name, address, email…)
// come from the server (useBranding); SUPPORT_PAGE_URL is only the loading fallback.
// Keep MESSAGE_MEMORY_HOURS in sync with the backend's chat_memory.TTL_HOURS.
export const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";
export const SUPPORT_PAGE_URL = "https://www.facebook.com/profile.php?id=61595458403534";
export const MESSAGE_MEMORY_HOURS = 24;
