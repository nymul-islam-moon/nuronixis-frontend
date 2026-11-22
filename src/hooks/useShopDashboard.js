import { useQuery } from "@tanstack/react-query";
import { fetchShopDashboard } from "../api";

// The shop home summary; refreshed every 30 seconds (messages and orders move during the day).
export function useShopDashboard() {
  const q = useQuery({ queryKey: ["shop-dashboard"], queryFn: fetchShopDashboard, refetchInterval: 30_000 });
  return { data: q.data, loading: q.isLoading, error: q.error?.message };
}
