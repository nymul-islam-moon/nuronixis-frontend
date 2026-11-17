import { useQuery } from "@tanstack/react-query";
import { pageMe } from "../api";

export const PAGE_ME_QUERY_KEY = ["page-me"];

export function usePageMe() {
  return useQuery({
    queryKey: PAGE_ME_QUERY_KEY,
    queryFn: pageMe,
    enabled: !!localStorage.getItem("page_token"),
    staleTime: 60_000,
  });
}
