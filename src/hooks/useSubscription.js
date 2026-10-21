import { useQuery } from "@tanstack/react-query";
import { fetchMySubscription } from "../api";
import { QK } from "../lib/queryKeys";
import { extractData } from "../lib/apiHelpers";

export function useSubscription() {
  const query = useQuery({
    queryKey: QK.PAGE_SUBSCRIPTION,
    queryFn: fetchMySubscription,
    enabled: !!localStorage.getItem("page_token"),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const sub = extractData(query.data);

  const expiryMs = sub?.server_paid_until ? new Date(sub.server_paid_until).getTime() : null;
  const diffMs = expiryMs ? expiryMs - Date.now() : null;
  const hoursUntilExpiry = diffMs != null ? diffMs / (1000 * 60 * 60) : null;
  const isExpired = diffMs != null ? diffMs <= 0 : false;
  const messagesRemaining = sub?.messages_remaining ?? null;
  const isLowMessages = !isExpired && typeof messagesRemaining === "number" && messagesRemaining > 0 && messagesRemaining <= 10;

  return {
    subscription: sub,
    isLoading: query.isLoading,
    isError: query.isError,
    hoursUntilExpiry,
    isExpired,
    isLowMessages,
    messagesRemaining,
  };
}
