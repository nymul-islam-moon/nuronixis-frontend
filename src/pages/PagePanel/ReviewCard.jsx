import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { fetchMyReview } from "../../api";

// Shop dashboard: after 14 days with Nuronixis, the shop is invited to review us. Before that, nothing shows.
// A shop that already reviewed sees the review's status and can edit it.
const STATUS = {
  waiting: { label: "Waiting for approval", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  published: { label: "Shown on the home page", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  hidden: { label: "Not shown", cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
};

export default function ReviewCard() {
  const { data } = useQuery({ queryKey: ["my-review"], queryFn: fetchMyReview, staleTime: 5 * 60_000, retry: false });
  if (!data) return null;
  const { review, eligible } = data;

  if (review) {
    const status = STATUS[review.status] || STATUS.waiting;
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60" data-testid="review-card">
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">Thank you for reviewing Nuronixis</p>
          <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${status.cls}`} data-testid="review-card-status">{status.label}</span>
        </div>
        <Link to="/shop/review" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Edit your review</Link>
      </div>
    );
  }

  if (!eligible) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300/60 bg-gradient-to-r from-amber-100/70 via-white to-white p-5 shadow-sm dark:border-amber-500/30 dark:from-amber-500/10 dark:via-slate-900/60 dark:to-slate-900/60" data-testid="review-card">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-xl" aria-hidden="true">🎉</span>
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">Congratulations! 14 days with Nuronixis.</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            You are running your shop smarter now. Tell other shop owners how it is helping you. Your review can help them decide.
          </p>
        </div>
      </div>
      <Link to="/shop/review" className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-500" data-testid="review-card-cta">Write your review</Link>
    </div>
  );
}
