import { useQuery } from "@tanstack/react-query";
import { fetchMyJourney } from "../../api";

// Shop dashboard: how many days the shop has been with Nuronixis, counted from the day its Page was added.
export default function WithUsCard() {
  const { data: j } = useQuery({ queryKey: ["my-journey"], queryFn: fetchMyJourney, staleTime: 60 * 60_000, retry: false });
  if (!j) return null;
  const days = j.days_with_us;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60" data-testid="with-us-card">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">With Nuronixis</p>
        <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white" data-testid="with-us-days">
          {days} day{days === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );
}
