import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPage } from "../api";
import { QK } from "../lib/queryKeys";
import { extractData } from "../lib/apiHelpers";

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
