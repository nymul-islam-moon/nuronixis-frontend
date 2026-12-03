import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { fetchMyReview } from "../../api";

// Shop dashboard: after 14 days with Nuronixis, the shop is invited to review us. It disappears once the review is sent.
export default function ReviewCard() {
  const { data } = useQuery({ queryKey: ["my-review"], queryFn: fetchMyReview, staleTime: 5 * 60_000, retry: false });
  if (!data) return null;
  const { review, eligible } = data;

  // Shown only until the shop has written its review; after that it disappears.
  if (review || !eligible) return null;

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
