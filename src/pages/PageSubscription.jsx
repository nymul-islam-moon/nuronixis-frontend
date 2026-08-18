import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchMySubscription, fetchAvailableBundlePacks } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
function fmtN(v) { return (v ?? 0).toLocaleString("en-BD"); }
function fmtBdt(v) { return `${Number(v ?? 0).toLocaleString("en-BD")} BDT`; }

const STATE_COLORS = {
  active:  "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  halted:  "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  grace:   "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  inactive:"bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
};

function StateChip({ state }) {
  const cls = STATE_COLORS[state] || STATE_COLORS.inactive;
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${cls}`}>
      {state?.replaceAll("_", " ") || "—"}
    </span>
  );
}

function Metric({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{value}</p>
      {sub && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function stateHelpText(state) {
  switch (state) {
    case "active":   return "Your subscription is active. Messages will decrement as customers chat with the bot.";
    case "halted":   return "Message balance depleted. The bot will send a halt reply until admin tops up the plan.";
    case "grace":    return "Server access has expired. You are in the grace window. Contact admin before the countdown ends — after that, the page is wiped.";
    case "inactive": return "No plan attached yet. Ask admin to assign a BundlePack so the bot can go live.";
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
  useAuthGuard(subQ.error, packsQ.error);

  const sub = subQ.data;
  const packs = (packsQ.data ?? []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const currentCode = sub?.bundle_pack_code;

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">My Subscription</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your current plan, remaining messages, and available upgrade tiers.
          </p>
        </div>

        {/* Current plan snapshot */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Current plan</h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {sub ? stateHelpText(sub.subscription_state) : "Loading…"}
              </p>
            </div>
            {sub && <StateChip state={sub.subscription_state} />}
          </div>

          {subQ.isLoading && (
            <p className="text-sm text-gray-500 dark:text-gray-400">Loading your subscription…</p>
          )}

          {sub && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Metric label="Plan" value={sub.bundle_pack_name || "—"}
                  sub={sub.bundle_pack_code ? `code: ${sub.bundle_pack_code}` : "no plan assigned"} />
                <Metric label="Messages remaining" value={fmtN(sub.messages_remaining)}
                  sub="decrements per customer message" />
                <Metric label="Product slots" value={`${fmtN(sub.product_slots_remaining)} / ${fmtN(sub.product_slots_purchased)}`}
                  sub={`${fmtN(sub.product_slots_used)} used`} />
                <Metric label="Server paid until" value={fmtDate(sub.server_paid_until)}
                  sub={sub.subscription_state === "grace" && sub.grace_days_remaining != null
                    ? `${sub.grace_days_remaining} grace day(s) left`
                    : null} />
              </div>

              {sub.subscription_state === "grace" && (
                <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
                  <p className="font-medium">Grace period in progress.</p>
                  <p className="mt-1">
                    Your server access has expired. You have {sub.grace_days_remaining ?? "—"} day(s) before this page and its data are wiped.
                    Contact admin to renew.
                  </p>
                </div>
              )}
              {sub.subscription_state === "halted" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
                  Your message balance is depleted. The bot will send a halt reply until admin adds more messages.
                </div>
              )}
              {sub.subscription_state === "inactive" && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02] p-4 text-sm text-gray-600 dark:text-gray-400">
                  No plan is attached yet. Ask admin to assign one of the plans below.
                </div>
              )}
            </>
          )}
        </div>

        {/* Available plans */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="px-5 py-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Available plans</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              To change your plan, contact your administrator. Only admins can assign or upgrade BundlePacks.
            </p>
          </div>
          {packsQ.isLoading && (
            <div className="px-5 py-10 text-center text-sm text-gray-400">Loading plans…</div>
          )}
          {!packsQ.isLoading && packs.length === 0 && (
            <div className="px-5 py-10 text-center text-sm text-gray-400">No plans available.</div>
          )}
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {packs.map((p) => {
              const isCurrent = p.code === currentCode;
              return (
                <li key={p.id} className="px-5 py-4 sm:px-6 hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-base font-semibold text-gray-800 dark:text-white/90">{p.name}</p>
                        <span className="text-xs font-mono text-gray-400">{p.code}</span>
                        {p.is_trial && (
                          <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                            Trial
                          </span>
                        )}
                        {isCurrent && (
                          <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400">
                            Current plan
                          </span>
                        )}
                      </div>
                      {p.description && (
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{p.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                        <span><strong className="text-gray-700 dark:text-gray-300">{p.duration_days}</strong> days</span>
                        <span><strong className="text-gray-700 dark:text-gray-300">{fmtN(p.base_messages)}</strong> base messages</span>
                        <span>up to <strong className="text-gray-700 dark:text-gray-300">{fmtN(p.max_products)}</strong> products</span>
                        {p.msg_per_skipped_product > 0 && (
                          <span>+ <strong className="text-gray-700 dark:text-gray-300">{p.msg_per_skipped_product}</strong> msgs / skipped product</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{fmtBdt(p.price_bdt)}</p>
                      <p className="text-xs text-gray-400">per {p.duration_days}d</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Layout>
  );
}
