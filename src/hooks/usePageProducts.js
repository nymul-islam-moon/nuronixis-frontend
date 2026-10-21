import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPageProducts, deletePageProduct, updateLiveProductSafeFields } from "../api";
import { QK } from "../lib/queryKeys";
import { extractList } from "../lib/apiHelpers";

export function usePageProducts() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: QK.PAGE_PRODUCTS,
    queryFn: () => fetchPageProducts(0, 1000),
    enabled: !!localStorage.getItem("page_token"),
  });

  return {
    products: extractList(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    invalidate: () => qc.invalidateQueries({ queryKey: QK.PAGE_PRODUCTS }),
  };
}

export function useDeletePageProduct() {
  const qc = useQueryClient();
  return async (productId) => {
    await deletePageProduct(productId);
    // Invalidate both: products page view + uploads queue (slot count depends on it)
    qc.invalidateQueries({ queryKey: QK.PAGE_PRODUCTS });
    qc.invalidateQueries({ queryKey: QK.PAGE_UPLOADS });
  };
}

export function useUpdatePageProduct() {
  const qc = useQueryClient();
  return async (productId, patch) => {
    const result = await updateLiveProductSafeFields(productId, patch);
    qc.invalidateQueries({ queryKey: QK.PAGE_PRODUCTS });
    return result;
  };
}
