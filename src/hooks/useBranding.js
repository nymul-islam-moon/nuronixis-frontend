import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSiteBranding } from "../api";
import { APP_NAME, SUPPORT_PAGE_URL } from "../constants/legal";

export const BRANDING_QUERY_KEY = ["site_branding"];
const CACHE_KEY = "nuronixis.site_branding.v1";

// Used while loading or if the API is unreachable, so the site never shows a blank company.
export const DEFAULT_COMPANY = {
  product_name: APP_NAME,
  name: "Nuronixis",
  owner: "Nymul Islam Moon",
  website: "https://nuronixis.com",
  address: "H12, Road 1, Pallabi, Mirpur 12, Dhaka-1216, Bangladesh",
  phone: "",
  email: "",
  support_url: SUPPORT_PAGE_URL,
};

// The last answer is kept in the browser, so every page shows the company details at once
// and the request only refreshes them in the background.
function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    return raw?.data ? raw : null;
  } catch {
    return null;
  }
}
function writeCache(data) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ data, at: Date.now() })); } catch { /* storage unavailable */ }
}

// Company details from Admin → Settings → Company details. The logo is drawn in code (BrandLogo).
export function useBranding() {
  const cached = readCache();
  const { data } = useQuery({
    queryKey: BRANDING_QUERY_KEY,
    queryFn: async () => {
      const fresh = await fetchSiteBranding();
      writeCache(fresh);
      return fresh;
    },
    initialData: cached?.data,
    initialDataUpdatedAt: cached?.at,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  // Memoised so the object is stable between renders (forms reset from it in an effect).
  const company = useMemo(() => ({ ...DEFAULT_COMPANY, ...(data?.company ?? {}) }), [data?.company]);
  return { company };
}
