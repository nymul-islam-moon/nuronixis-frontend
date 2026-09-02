import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPendingOrders, approveOrder, rejectOrder } from "../api";
import { QK } from "../lib/queryKeys";
import { extractList } from "../lib/apiHelpers";

export function usePendingOrders(offset = 0, limit = 20) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: [...QK.PAGE_ORDERS, offset, limit],
    queryFn: () => fetchPendingOrders(offset, limit),
    enabled: !!localStorage.getItem("page_token"),
  });

  return {
    orders: extractList(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    invalidate: () => qc.invalidateQueries({ queryKey: QK.PAGE_ORDERS }),
    approveOrder: async (orderId) => {
      await approveOrder(orderId);
      qc.invalidateQueries({ queryKey: QK.PAGE_ORDERS });
    },
    rejectOrder: async (orderId, note) => {
      await rejectOrder(orderId, note);
      qc.invalidateQueries({ queryKey: QK.PAGE_ORDERS });
    },
  };
}
