import { useQuery } from "@tanstack/react-query";
import { fetchMyJourney } from "../../api";

// Shop dashboard: how long the Page has been connected to Facebook, in days.
export default function ConnectionCard() {
  const { data: c } = useQuery({ queryKey: ["my-journey"], queryFn: fetchMyJourney, staleTime: 60 * 60_000, retry: false });
  if (!c) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60" data-testid="connection-card">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Facebook connection</p>
        {c.connected ? (
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white" data-testid="connected-days">
            Connected for {c.connected_days} day{c.connected_days === 1 ? "" : "s"}
          </p>
        ) : (
          <p className="mt-1 text-lg font-extrabold text-amber-700 dark:text-amber-300" data-testid="connected-days">Not connected to Facebook</p>
        )}
      </div>
    </div>
  );
}
