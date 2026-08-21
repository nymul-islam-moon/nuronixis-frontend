import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import {
  fetchAllPageSubscriptions,
  sweepSubscriptionLifecycle,
  fetchCostCapSnapshot,
} from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { logInfo, logError } from "../../logger";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
function fmtN(v) { return (v ?? 0).toLocaleString("en-BD"); }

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

function Metric({ label, value, sub, tone }) {
  const toneCls =
    tone === "danger" ? "text-red-600 dark:text-red-400" :
    tone === "warn"   ? "text-amber-600 dark:text-amber-400" :
    "text-gray-800 dark:text-white/90";
  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-lg font-semibold ${toneCls}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AdminSubscriptions() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [assignPageId, setAssignPageId] = useState(null);
  const [assignPageName, setAssignPageName] = useState("");
  const [sweeping, setSweeping] = useState(false);
  const [sweepResult, setSweepResult] = useState(null);
  const [sweepError, setSweepError] = useState(null);

  const subsQ = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: fetchAllPageSubscriptions,
    refetchInterval: 30_000,
  });
  const capQ = useQuery({
    queryKey: ["admin-cost-cap"],
    queryFn: fetchCostCapSnapshot,
    refetchInterval: 30_000,
  });
  useAuthGuard(subsQ.error, capQ.error);

  const items = subsQ.data?.items ?? [];
  const counts = useMemo(() => {
    const c = { all: items.length, active: 0, halted: 0, grace: 0, inactive: 0 };
    for (const it of items) {
      if (c[it.subscription_state] != null) c[it.subscription_state] += 1;
    }
    return c;
  }, [items]);

  const filtered = filter === "all" ? items : items.filter((i) => i.subscription_state === filter);
  const cap = capQ.data;

  async function handleSweep() {
    if (!confirm("Run the subscription lifecycle sweep now? This drives ACTIVE/HALTED → GRACE and GRACE → hard-delete based on server_paid_until.")) return;
    setSweeping(true);
    setSweepError(null);
    setSweepResult(null);
    logInfo("[ADMIN SUBS] Manual lifecycle sweep triggered");
    try {
      const res = await sweepSubscriptionLifecycle();
      setSweepResult(res);
      logInfo("[ADMIN SUBS] Sweep complete", res);
      qc.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    } catch (err) {
      setSweepError(err.message);
      logError("[ADMIN SUBS] Sweep failed", { error: err.message });
    } finally {
      setSweeping(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Subscriptions</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Every page's current BundlePack, subscription state, and lifecycle countdown. Auto-refreshes every 30s.
            </p>
          </div>
          <button
            onClick={handleSweep}
            disabled={sweeping}
            className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {sweeping ? "Sweeping…" : "Lifecycle sweep now"}
          </button>
        </div>

        {/* Cost cap card (S9.M4) */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Daily cost cap (S9.M4)</h3>
            {cap?.throttled && (
              <span className="inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400">
                Throttling non-critical calls
              </span>
            )}
          </div>
          {capQ.isLoading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>}
          {cap && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric label="Today (USD)" value={`$${Number(cap.today_usd ?? 0).toFixed(4)}`} />
              <Metric label="Daily cap (USD)" value={`$${Number(cap.cap_usd ?? 0).toFixed(2)}`} />
              <Metric
                label="Remaining"
                value={`$${Math.max(0, (cap.cap_usd ?? 0) - (cap.today_usd ?? 0)).toFixed(4)}`}
                tone={cap.throttled ? "danger" : undefined}
              />
              <Metric
                label="Status"
                value={cap.throttled ? "Throttled" : "OK"}
                tone={cap.throttled ? "danger" : undefined}
                sub="Critical (intent classify) always allowed"
              />
            </div>
          )}
        </div>

        {sweepResult && (
          <div className="rounded-xl border border-green-200 bg-green-50 dark:border-green-500/30 dark:bg-green-500/10 p-4 text-sm text-green-800 dark:text-green-300">
            <p className="font-medium mb-1">Sweep complete.</p>
            <p>Scanned {sweepResult.scanned} account(s). Transitions: {Object.keys(sweepResult.transitions).length === 0 ? "none" : JSON.stringify(sweepResult.transitions)}. Deleted pages: {sweepResult.deleted_pages?.length ?? 0}. Grace window: {sweepResult.grace_window_days} day(s).</p>
          </div>
        )}
        {sweepError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            Sweep failed: {sweepError}
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            ["all", "All"], ["active", "Active"], ["halted", "Halted"],
            ["grace", "Grace"], ["inactive", "Inactive"],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={[
                "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium border transition",
                filter === k
                  ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.02]",
              ].join(" ")}
            >
              {label}
              <span className="text-xs text-gray-400">{counts[k] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Subscriptions table */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Page", "State", "BundlePack", "Messages", "Slots", "Server paid until", "Grace", ""].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {subsQ.isLoading && (
                  <tr><td colSpan={8} className="px-5 py-10 text-center text-sm text-gray-400">Loading…</td></tr>
                )}
                {!subsQ.isLoading && filtered.length === 0 && (
                  <tr><td colSpan={8} className="px-5 py-10 text-center text-sm text-gray-400">
                    No pages match this filter.
                  </td></tr>
                )}
                {filtered.map((it) => (
                  <tr key={it.page_id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-3 sm:px-6 text-sm">
                      <div className="font-medium text-gray-800 dark:text-white/90">
                        {it.page_name || it.page_username || <span className="italic text-gray-400">(unnamed)</span>}
                      </div>
                      <div className="text-xs text-gray-400 font-mono">{it.page_id.slice(0, 8)}</div>
                    </td>
                    <td className="px-5 py-3 sm:px-6 text-sm"><StateChip state={it.subscription_state} /></td>
                    <td className="px-5 py-3 sm:px-6 text-sm">
                      {it.bundle_pack_name ? (
                        <>
                          <div className="text-gray-700 dark:text-gray-300">{it.bundle_pack_name}</div>
                          <div className="text-xs text-gray-400 font-mono">{it.bundle_pack_code}</div>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300">
                      {fmtN(it.messages_remaining)}
                    </td>
                    <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300">
                      {fmtN(it.product_slots_remaining)} / {fmtN(it.product_slots_purchased)}
                    </td>
                    <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">
                      {fmtDate(it.server_paid_until)}
                    </td>
                    <td className="px-5 py-3 sm:px-6 text-sm">
                      {it.subscription_state === "grace" && it.grace_days_remaining != null ? (
                        <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400">
                          {it.grace_days_remaining} day{it.grace_days_remaining === 1 ? "" : "s"} left
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 sm:px-6 text-right">
                      <button
                        onClick={() => {
                          setAssignPageId(it.page_id);
                          setAssignPageName(it.page_name || it.page_username || "");
                        }}
                        className="text-xs font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300"
                      >
                        Assign / change plan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {assignPageId && (
        <AssignSubscriptionModal
          pageId={assignPageId}
          pageName={assignPageName}
          onClose={() => setAssignPageId(null)}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ["admin-subscriptions"] });
          }}
        />
      )}
    </Layout>
  );
}
