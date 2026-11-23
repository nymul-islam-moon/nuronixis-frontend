import { useQuery } from "@tanstack/react-query";
import { fetchMyWelcomeOffer } from "../../api";

// Shop dashboard: the welcome offer line for a new shop (its first 14 days, while the offer is on).
export default function WelcomeOfferCard() {
  const { data: offer } = useQuery({ queryKey: ["my-welcome-offer"], queryFn: fetchMyWelcomeOffer, staleTime: 10 * 60_000, retry: false });
  if (!offer) return null;
  return (
    <div className="flex items-start gap-4 rounded-3xl border border-brand-500/20 bg-gradient-to-r from-brand-500/10 via-indigo-500/10 to-transparent p-5 dark:border-brand-500/30" data-testid="welcome-offer">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-xl" aria-hidden="true">🎁</span>
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-extrabold text-slate-900 dark:text-white">Welcome to Nuronixis</p>
        <p className="text-sm text-slate-700 dark:text-slate-200">{offer.text_en}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400" lang="bn">{offer.text_bn}</p>
      </div>
    </div>
  );
}
