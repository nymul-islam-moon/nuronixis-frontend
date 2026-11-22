import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { fetchMySubscription, fetchAvailableBundlePacks, fetchMySubscriptionHistory } from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { QK } from "../../lib/queryKeys";
import SubscriptionHistory from "../../components/SubscriptionHistory";
import SubscriptionAlerts from "../../components/SubscriptionAlerts";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
function fmtN(v) { return (v ?? 0).toLocaleString("en-BD"); }
function fmtBdt(v) { return `${Number(v ?? 0).toLocaleString("en-BD")} BDT`; }

const STATE_CONFIG = {
  active: {
    bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    dot: "bg-emerald-500",
  },
  halted: {
    bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    dot: "bg-amber-500",
  },
  grace: {
    bg: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    dot: "bg-rose-500 animate-pulse",
  },
  inactive: {
    bg: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
    dot: "bg-slate-400",
  },
};

function StateChip({ state }) {
  const cfg = STATE_CONFIG[state] || STATE_CONFIG.inactive;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${cfg.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <span className="capitalize">{state?.replaceAll("_", " ") || "—"}</span>
    </span>
  );
}

function Metric({ label, value, sub, highlight }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 transition-all hover:bg-slate-100/50 dark:hover:bg-slate-900/80">
      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-xl font-bold tracking-tight ${highlight ? "text-indigo-600 dark:text-indigo-400" : "text-slate-900 dark:text-white"}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">{sub}</p>}
    </div>
  );
}

function stateHelpText(state) {
  switch (state) {
    case "active":   return "Your subscription is fully active and processing messages seamlessly.";
    case "halted":   return "Message balance depleted. Auto-replies are paused until top-up.";
    case "grace":    return "Server access expired. Grace period is active — action required.";
    case "inactive": return "No active plan attached. Request assignment to launch.";
    default:         return "";
  }
}

export default function PageSubscription() {
  const subQ = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
    refetchInterval: 60_000,
  });
  const packsQ = useQuery({
    queryKey: ["available-bundle-packs"],
    queryFn: fetchAvailableBundlePacks,
  });
  const historyQ = useQuery({
    queryKey: QK.PAGE_SUB_HISTORY,
    queryFn: fetchMySubscriptionHistory,
  });
  useAuthGuard(subQ.error, packsQ.error);

  const sub = subQ.data;
  const packs = (packsQ.data ?? []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const currentCode = sub?.bundle_pack_code;

  return (
    <Layout>
      <div className="mx-auto max-w-7xl space-y-10 pb-12">
        {/* Page Header */}
        <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-white/90 via-brand-50/70 to-indigo-100/60 backdrop-blur-xl shadow-xl shadow-slate-200/60 dark:border-white/10 dark:from-white/[0.07] dark:via-brand-500/[0.08] dark:to-indigo-500/[0.06] dark:shadow-black/30 p-5 sm:p-8 text-slate-900 dark:text-slate-900 dark:text-white">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 dark:bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 dark:border-indigo-500/30 mb-3">
              Billing & Tier Management
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">My Subscription</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Manage your message quota, monitor server status, and explore available performance tiers.
            </p>
          </div>
        </div>

        <SubscriptionAlerts />

        {/* Current Plan Overview Card */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-xl shadow-slate-200/40 dark:shadow-none space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Current Plan Status</h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {sub ? stateHelpText(sub.subscription_state) : "Fetching subscription status…"}
              </p>
            </div>
            {sub && <StateChip state={sub.subscription_state} />}
          </div>

          {subQ.isLoading && (
            <div className="flex items-center justify-center py-8 text-slate-400 text-sm gap-2">
              <div className="w-4 h-4 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              Loading subscription details…
            </div>
          )}

          {sub && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Metric 
                  label="Assigned Plan" 
                  value={sub.bundle_pack_name || "Unassigned"}
                  sub={sub.bundle_pack_code ? `Code: ${sub.bundle_pack_code}` : "No plan active"} 
                  highlight
                />
                <Metric 
                  label="Messages Balance" 
                  value={fmtN(sub.messages_remaining)}
                  sub="Decrements per automated chat" 
                />
                <Metric 
                  label="Product Slots" 
                  value={`${fmtN(sub.product_slots_remaining)} / ${fmtN(sub.product_slots_purchased)}`}
                  sub={`${fmtN(sub.product_slots_used)} used by your products · remaining / total`} 
                />
                <Metric 
                  label="Server Expiry" 
                  value={fmtDate(sub.server_paid_until)}
                  sub={sub.subscription_state === "grace" && sub.grace_days_remaining != null
                    ? `⚠️ ${sub.grace_days_remaining} grace days left`
                    : "Standard renewal cycle"} 
                />
              </div>

              {sub.subscription_state === "grace" && (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/80 dark:bg-rose-950/30 p-4 text-sm text-rose-800 dark:text-rose-300 flex gap-3 items-start">
                  <svg className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                  <div>
                    <p className="font-semibold">Grace Period Active</p>
                    <p className="mt-0.5 text-xs opacity-90">
                      Your access has expired. You have {sub.grace_days_remaining ?? "—"} day(s) before system resources and data are permanently purged.
                    </p>
                  </div>
                </div>
              )}
              {sub.subscription_state === "halted" && (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-300 flex gap-3 items-start">
                  <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  <p className="text-xs font-medium leading-relaxed">
                    Message balance reached zero. The bot is responding with a halt message until your balance is topped up.
                  </p>
                </div>
              )}
              {sub.subscription_state === "inactive" && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 text-xs text-slate-600 dark:text-slate-400">
                  No active tier assigned. Review the options below and contact an administrator to activate a bundle.
                </div>
              )}
            </>
          )}
        </div>

        {/* Pricing Cards Section */}
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Available Bundle Packs</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select a tier suitable for your usage. Plan changes are processed by system administrators.
            </p>
          </div>

          {packsQ.isLoading && (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-12 text-center text-sm text-slate-400">
              Loading available tiers…
            </div>
          )}

          {!packsQ.isLoading && packs.length === 0 && (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-12 text-center text-sm text-slate-400">
              No plan bundles are currently available.
            </div>
          )}

          {!packsQ.isLoading && packs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packs.map((p) => {
                const isCurrent = p.code === currentCode;
                return (
                  <div
                    key={p.id}
                    className={`relative flex flex-col justify-between rounded-3xl border p-7 transition-all duration-200 hover:-translate-y-1 ${
                      isCurrent
                        ? "border-emerald-500/60 bg-gradient-to-b from-emerald-500/5 via-white to-white dark:from-emerald-500/10 dark:via-slate-900 dark:to-slate-900 shadow-xl shadow-emerald-500/10 ring-2 ring-emerald-500/20"
                        : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-none hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div>
                      {/* Top Badges & Title */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div>
                          <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">{p.name}</h4>
                          <span className="inline-block mt-0.5 text-[11px] font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                            {p.code}
                          </span>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500 text-white shadow-sm shadow-emerald-500/30">
                              Current Plan
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Pricing Display */}
                      <div className="my-5 pb-5 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                            {fmtBdt(p.price_bdt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 font-medium">Billed every {p.duration_days} days</p>
                      </div>

                      {/* Description */}
                      {p.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed line-clamp-2 min-h-[2.5rem]">
                          {p.description}
                        </p>
                      )}

                      {/* Specs List */}
                      <ul className="space-y-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <li className="flex items-center gap-2.5">
                          <div className="p-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
                          </div>
                          <span><strong className="text-slate-900 dark:text-white font-semibold">{p.duration_days}</strong> Days Duration</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <div className="p-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
                          </div>
                          <span><strong className="text-slate-900 dark:text-white font-semibold">{fmtN(p.base_messages)}</strong> Included Messages</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <div className="p-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
                          </div>
                          <span>Up to <strong className="text-slate-900 dark:text-white font-semibold">{fmtN(p.max_products)}</strong> Product Slots</span>
                        </li>
                        {p.msg_per_skipped_product > 0 && (
                          <li className="flex items-center gap-2.5">
                            <div className="p-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
                            </div>
                            <span>+<strong className="text-slate-900 dark:text-white font-semibold">{p.msg_per_skipped_product}</strong> msgs / skipped product</span>
                          </li>
                        )}
                      </ul>
                    </div>

                    {/* Card Action Hint */}
                    <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
                      <span className={`text-xs font-semibold ${isCurrent ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"}`}>
                        {isCurrent ? "Active Plan Tier" : "Contact Admin to Upgrade"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Subscription history — same component the admin panel renders */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-xl shadow-slate-200/40 dark:shadow-none">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Subscription History</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Every plan you have bought, with any top-ups applied during that plan.
            </p>
          </div>
          <SubscriptionHistory
            data={historyQ.data}
            isLoading={historyQ.isLoading}
            isError={historyQ.isError}
            emptyLabel="No subscription history yet."
          />
        </div>
      </div>
    </Layout>
  );
}