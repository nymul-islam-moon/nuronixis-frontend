import { useQueryClient } from "@tanstack/react-query";
import { deletePageProduct, updateLiveProductSafeFields } from "../api";
import { QK } from "../lib/queryKeys";
const refreshProductLists = (qc) => qc.invalidateQueries({ queryKey: QK.LIST_ALL("page-products") });

export function useDeletePageProduct() {
  const qc = useQueryClient();
  return async (productId) => {
    await deletePageProduct(productId);
    // Invalidate both: products page view + uploads queue (slot count depends on it)
    qc.invalidateQueries({ queryKey: QK.PAGE_PRODUCTS });
    refreshProductLists(qc);
    qc.invalidateQueries({ queryKey: QK.LIST_ALL("page-upload-queue") });
  };
}

export function useUpdatePageProduct() {
  const qc = useQueryClient();
  return async (productId, patch) => {
    const result = await updateLiveProductSafeFields(productId, patch);
    qc.invalidateQueries({ queryKey: QK.PAGE_PRODUCTS });
    refreshProductLists(qc);
    return result;
  };
}
