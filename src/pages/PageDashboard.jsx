import { useQueries } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { pageMeAccount, pageMeCosts } from "../api";
import { usePageAuthGuard } from "../hooks/usePageAuthGuard";
import { useDarkMode } from "../context/DarkModeContext";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function fmtDay(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtPrice(cents) {
  return `${(cents / 100).toLocaleString("en-BD", { minimumFractionDigits: 2 })} BDT`;
}
function fmtBdt(v) { return `${Number(v).toLocaleString("en-BD", { minimumFractionDigits: 2 })} BDT`; }
function fmtN(v) { return (v ?? 0).toLocaleString("en-BD"); }

const STATUS_COLORS = {
  active: "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  grace:  "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  lapsed: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  new:    "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
  messages_depleted: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  access_lapsed: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  deleted: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

function StatusChip({ status, size = "sm" }) {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400";
  const sizeCls = size === "lg" ? "text-sm px-3 py-1" : "text-xs px-2.5 py-0.5";
  return (
    <span className={`inline-flex items-center font-medium rounded-full capitalize ${sizeCls} ${cls}`}>
      {status?.replaceAll("_", " ")}
    </span>
  );
}

function BigMetric({ label, value, sub, danger, warn }) {
  const valueCls = danger
    ? "text-red-600 dark:text-red-400"
    : warn
      ? "text-amber-600 dark:text-amber-400"
      : "text-gray-800 dark:text-white/90";
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      <p className={`text-3xl font-bold ${valueCls}`}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{sub}</p>}
    </div>
  );
}

export default function PageDashboard() {
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useDarkMode();

  const results = useQueries({
    queries: [
      { queryKey: ["page-me-account"], queryFn: pageMeAccount },
      { queryKey: ["page-me-costs"],   queryFn: () => pageMeCosts(0, 20) },
    ],
  });
  const [accountQ, costsQ] = results;
  usePageAuthGuard(accountQ.error, costsQ.error);

  const acc = accountQ.data;
  const costs = costsQ.data?.items ?? [];
  const loading = results.some((r) => r.isLoading);

  const displayName =
    (typeof acc?.server_tier === "object" && acc?.server_tier?.display_name) ||
    localStorage.getItem("page_name") ||
    localStorage.getItem("page_username") ||
    "Your page";

  function handleLogout() {
    localStorage.removeItem("page_token");
    localStorage.removeItem("page_username");
    localStorage.removeItem("page_name");
    navigate("/page/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-b border-gray-100 dark:border-gray-800">
        <div className="mx-auto max-w-screen-xl px-4 md:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/cuebee-logo.png" className="w-8 h-8 rounded-full object-cover" alt="CueBee" />
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white/90 leading-tight">CueBee — Page Owner</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">{localStorage.getItem("page_username") || "signed in"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleDark}
              className="h-9 w-9 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 flex items-center justify-center"
              aria-label="Toggle dark mode"
            >
              {dark ? "☀" : "☾"}
            </button>
            <button
              onClick={handleLogout}
              className="h-9 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-screen-xl px-4 md:px-6 lg:px-8 py-6 space-y-6">
        {/* Page title */}
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">My Account</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your current bot balance, server status, and recent activity.
          </p>
        </div>

        {loading && (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-400">
            Loading your account…
          </div>
        )}

        {!loading && accountQ.error && accountQ.error.message !== "UNAUTHORIZED" && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-400">
            Failed to load account: {accountQ.error.message}
          </div>
        )}

        {!loading && acc && (
          <>
            {/* Status banner */}
            {acc.messages_remaining === 0 && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">
                  ⚠ Your message balance is empty. The bot has stopped responding to customer messages.
                  Contact your admin to top up.
                </p>
              </div>
            )}
            {acc.messages_remaining > 0 && acc.messages_remaining <= 500 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  Only {fmtN(acc.messages_remaining)} messages left. Consider topping up soon.
                </p>
              </div>
            )}
            {acc.server_status === "grace" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  Your server access is in grace period (payment overdue). Please renew — after 30 days your catalog will be wiped.
                </p>
              </div>
            )}
            {acc.server_status === "lapsed" && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">
                  Your server access has lapsed. The bot is offline. Contact your admin to renew.
                </p>
              </div>
            )}

            {/* Big metrics row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <BigMetric
                label="Server Status"
                value={<StatusChip status={acc.server_status} size="lg" />}
                sub={acc.server_paid_until ? `Paid until ${fmtDay(acc.server_paid_until)}` : "No active server access"}
              />
              <BigMetric
                label="Product Slots Remaining"
                value={fmtN(acc.product_slots_remaining)}
                sub={`${fmtN(acc.product_slots_used)} of ${fmtN(acc.product_slots_purchased)} used`}
                warn={acc.product_slots_remaining === 0 && acc.product_slots_purchased > 0}
              />
              <BigMetric
                label="Messages Remaining"
                value={fmtN(acc.messages_remaining)}
                sub={acc.messages_remaining === 0 ? "Bot is not responding" : "Bot is live"}
                danger={acc.messages_remaining === 0}
                warn={acc.messages_remaining > 0 && acc.messages_remaining <= 500}
              />
            </div>

            {/* Second row — tier + catalog + cost */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <BigMetric
                label="Server Tier"
                value={acc.server_tier?.display_name || "—"}
                sub={acc.server_tier ? `${fmtPrice(acc.server_tier.price_cents)}/month · up to ${fmtN(acc.server_tier.catalog_max)} products` : "None assigned"}
              />
              <BigMetric
                label="Catalog Status"
                value={<StatusChip status={acc.catalog_status} size="lg" />}
                sub={acc.messages_depleted_at ? `Depleted on ${fmtDay(acc.messages_depleted_at)}` : null}
              />
              <BigMetric
                label="Total Cost To Date"
                value={acc.costs ? fmtBdt(acc.costs.total_bdt) : "—"}
                sub={acc.costs ? `${fmtN(acc.costs.op_count)} operations` : null}
              />
            </div>

            {/* Recent purchases */}
            <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="px-5 py-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
                <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Recent Purchases</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Last 10 purchases recorded by your admin.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {["When", "SKU Type", "Amount", "Granted"].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {(acc.recent_purchases || []).length === 0 && (
                      <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400">No purchases yet.</td></tr>
                    )}
                    {(acc.recent_purchases || []).map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300">{fmtDate(p.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300 capitalize">{p.sku_type.replaceAll("_", " ")}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm font-medium text-gray-800 dark:text-white/90">{fmtPrice(p.amount_paid_cents)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">
                          {p.granted_server_days > 0 && `${p.granted_server_days} days`}
                          {p.granted_product_slots > 0 && `${p.granted_product_slots} slots`}
                          {p.granted_messages > 0 && `${fmtN(p.granted_messages)} msgs`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent cost entries */}
            <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="px-5 py-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
                <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Recent Activity Costs</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Each row is one operation (LLM call, embedding, customer conversation).</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {["When", "Operation", "Cost (BDT)"].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {costs.length === 0 && (
                      <tr><td colSpan={3} className="px-5 py-10 text-center text-sm text-gray-400">No activity yet.</td></tr>
                    )}
                    {costs.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">{fmtDate(c.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300">{c.operation.replaceAll("_", " ")}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-800 dark:text-white/90">{fmtBdt(c.cost_bdt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="text-center text-xs text-gray-400 dark:text-gray-500 pt-2 pb-8">
              Need to top up or upgrade? Contact your CueBee admin.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
