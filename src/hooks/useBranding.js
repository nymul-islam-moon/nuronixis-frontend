import { useQuery } from "@tanstack/react-query";
import { fetchSiteBranding } from "../api";

export const BRANDING_QUERY_KEY = ["site_branding"];

// Logo uploaded in Admin → Settings → Branding. `logoUrl` is null until one
// is uploaded (or while loading / if the API is unreachable).
export function useBranding() {
  const { data } = useQuery({
    queryKey: BRANDING_QUERY_KEY,
    queryFn: fetchSiteBranding,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  return { logoUrl: data?.logoUrl ?? null };
}
