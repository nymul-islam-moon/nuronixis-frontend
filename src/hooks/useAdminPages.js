import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPages, fetchPage } from "../api";
import { QK } from "../lib/queryKeys";
import { extractList, extractData } from "../lib/apiHelpers";

export function useAdminPages() {
  const query = useQuery({
    queryKey: QK.ADMIN_PAGES,
    queryFn: fetchPages,
    enabled: !!localStorage.getItem("admin_token"),
  });

  return {
    pages: extractList(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useAdminPage(pageId) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: QK.ADMIN_PAGE(pageId),
    queryFn: () => fetchPage(pageId),
    enabled: !!pageId && !!localStorage.getItem("admin_token"),
  });

  return {
    page: extractData(query.data) ?? {},
    rawData: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    invalidate: () => qc.invalidateQueries({ queryKey: QK.ADMIN_PAGE(pageId) }),
  };
}
