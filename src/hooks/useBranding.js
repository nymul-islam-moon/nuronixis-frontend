import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSiteBranding } from "../api";
import { APP_NAME, SUPPORT_PAGE_URL } from "../constants/legal";

export const BRANDING_QUERY_KEY = ["site_branding"];

// Used while loading or if the API is unreachable, so the site never shows a blank company.
export const DEFAULT_COMPANY = {
  product_name: APP_NAME,
  name: "MAAZ NEURAL",
  website: "https://maazneural.com",
  address: "",
  phone: "",
  email: "",
  support_url: SUPPORT_PAGE_URL,
};

// Logo and company details from Admin → Settings → Branding & Legal. `logoUrl` is null
// until a logo is uploaded (or while loading / if the API is unreachable).
export function useBranding() {
  const { data } = useQuery({
    queryKey: BRANDING_QUERY_KEY,
    queryFn: fetchSiteBranding,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  // Memoised so the object is stable between renders (forms reset from it in an effect).
  const company = useMemo(() => ({ ...DEFAULT_COMPANY, ...(data?.company ?? {}) }), [data?.company]);
  return { logoUrl: data?.logoUrl ?? null, company };
}
