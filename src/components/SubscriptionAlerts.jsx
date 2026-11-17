import { useQuery } from "@tanstack/react-query";
import { fetchMySubscriptionAlerts } from "../api";
import { QK } from "../lib/queryKeys";

/**
 * Owner-dashboard banners: expiring soon, messages low, replies paused.
 *
 * Computed on read by the backend — no cron and no notifications behind this.
 * Every banner points the owner at the same action: phone the admin, because
 * every subscription change is manual.
 */

const LEVEL_STYLES = {
  paused: "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300",
  warning: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300",
};

export default function SubscriptionAlerts() {
  const { data } = useQuery({
    queryKey: QK.PAGE_SUB_ALERTS,
    queryFn: fetchMySubscriptionAlerts,
    enabled: !!localStorage.getItem("page_token"),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const alerts = data?.alerts || [];
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2 mb-4">
      {alerts.map((a) => (
        <div
          key={a.code}
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            LEVEL_STYLES[a.level] || LEVEL_STYLES.warning
          }`}
        >
          <span className="mt-0.5">{a.level === "paused" ? "⛔" : "⚠️"}</span>
          <span>{a.message}</span>
        </div>
      ))}
    </div>
  );
}
