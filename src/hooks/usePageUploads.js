import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPageUploadsList } from "../api";
import { QK } from "../lib/queryKeys";
import { extractList } from "../lib/apiHelpers";

export function usePageUploads() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: QK.PAGE_UPLOADS,
    queryFn: () => fetchPageUploadsList(0, 1000),
    enabled: !!localStorage.getItem("page_token"),
  });

  return {
    uploads: extractList(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    invalidate: () => qc.invalidateQueries({ queryKey: QK.PAGE_UPLOADS }),
  };
}
