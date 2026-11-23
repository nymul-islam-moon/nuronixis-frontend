import { useQuery } from "@tanstack/react-query";
import { fetchMyJourney } from "../../api";

// Shop dashboard: the shop's day with Nuronixis out of 90 days (3 months). The day moves forward every day.
// Day 14 is marked: that is when the shop can start its review.
export default function JourneyCard() {
  const { data: j } = useQuery({ queryKey: ["my-journey"], queryFn: fetchMyJourney, staleTime: 60 * 60_000, retry: false });
  if (!j) return null;
  const pct = Math.min(100, Math.round((j.day / j.total_days) * 100));
  const reviewPct = Math.round((j.review_day / j.total_days) * 100);

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60" data-testid="journey-card">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Your journey with Nuronixis</p>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white" data-testid="journey-day">
            {j.done ? "3 months with us" : <>Day {j.day} <span className="text-base font-bold text-slate-400">of {j.total_days}</span></>}
          </p>
        </div>
        <div className="text-right">
          {j.connected ? (
            <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300" data-testid="connected-days">
              Connected for {j.connected_days} day{j.connected_days === 1 ? "" : "s"}
            </p>
          ) : (
            <p className="text-sm font-extrabold text-amber-700 dark:text-amber-300" data-testid="connected-days">Not connected to Facebook</p>
          )}
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{j.done ? "Thank you for growing with us." : `${j.total_days - j.day} days to go`}</p>
        </div>
      </div>
      <div className="relative mt-4 h-3 overflow-visible rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={j.total_days} aria-valuenow={j.day}>
        <div className="h-3 rounded-full bg-gradient-to-r from-brand-500 to-indigo-600 transition-all" style={{ width: `${pct}%` }} />
        <span className="absolute -top-1 h-5 w-0.5 bg-amber-400" style={{ left: `${reviewPct}%` }} aria-hidden="true" />
      </div>
      <p className="mt-2 text-[11px] text-slate-400">Day {j.review_day}: you can share your review of Nuronixis.</p>
    </div>
  );
}
