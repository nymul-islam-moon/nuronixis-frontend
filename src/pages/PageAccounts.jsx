import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import {
  fetchPages,
  fetchPageAccount, fetchPagePurchases, fetchPageCosts, fetchPageCostSummary,
  recordPurchase, downloadAdminInvoicePdf,
  fetchFailedProducts, deleteFailedProduct, clearFailedProducts,
  serverTierApi, productPackApi, messagePackApi,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";
import { logInfo, logWarn, logError } from "../logger";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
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

function StatusChip({ status }) {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400";
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${cls}`}>
      {status?.replaceAll("_", " ")}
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

/* ── Purchase modal ── */
function PurchaseModal({ pageId, onClose, onDone }) {
  const [skuType, setSkuType] = useState("server_access");
  const [skuRefId, setSkuRefId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bkash");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const tiers = useQuery({ queryKey: ["server-access-tiers"], queryFn: () => serverTierApi.list({ limit: 100, onlyActive: true }) });
  const packs = useQuery({ queryKey: ["product-packs"],       queryFn: () => productPackApi.list({ limit: 100, onlyActive: true }) });
  const msgs  = useQuery({ queryKey: ["message-packs"],       queryFn: () => messagePackApi.list({ limit: 100, onlyActive: true }) });

  const options = skuType === "server_access"
    ? (tiers.data?.items ?? []).map((t) => ({ id: t.id, label: `${t.display_name} — ${fmtPrice(t.price_cents)}/mo` }))
    : skuType === "product_pack"
      ? (packs.data?.items ?? []).map((p) => ({ id: p.id, label: `${p.display_name} — ${fmtPrice(p.price_cents)}` }))
      : (msgs.data?.items ?? []).map((p) => ({ id: p.id, label: `${p.display_name} — ${fmtPrice(p.price_cents)}` }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!skuRefId) { setError("Please select an SKU."); return; }
    const cents = Math.round(parseFloat(amount) * 100);
    if (!(cents > 0)) { setError("Enter the amount paid in BDT."); return; }
    setLoading(true);
    try {
      await recordPurchase(pageId, {
        sku_type: skuType,
        sku_ref_id: skuRefId,
        amount_paid_cents: cents,
        payment_method: method,
        payment_ref: ref || null,
        payment_note: note || null,
      });
      onDone();
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Record Purchase</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">SKU Type</label>
            <select value={skuType} onChange={(e) => { setSkuType(e.target.value); setSkuRefId(""); }}
              className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
              <option value="server_access">Server Access (monthly)</option>
              <option value="product_pack">Product Pack</option>
              <option value="message_pack">Message Pack</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">SKU</label>
            <select value={skuRefId} onChange={(e) => setSkuRefId(e.target.value)}
              className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
              <option value="">Select…</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Amount (BDT)</label>
              <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)}
                placeholder="650.00" required
                className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Payment Method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)}
                className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Payment Reference</label>
            <input type="text" value={ref} onChange={(e) => setRef(e.target.value)}
              placeholder="e.g. bKash trx id"
              className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Note</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
              {loading ? "Saving…" : "Record Purchase"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function PageAccounts() {
  const qc = useQueryClient();
  const [pageId, setPageId] = useState("");
  const [showPurchase, setShowPurchase] = useState(false);

  const pagesQ = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const pages = pagesQ.data?.items ?? [];

  const accountQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-account", pageId],
    queryFn: () => fetchPageAccount(pageId),
  });
  const purchasesQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-purchases", pageId],
    queryFn: () => fetchPagePurchases(pageId, 0, 20),
  });
  const costsQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-costs", pageId],
    queryFn: () => fetchPageCosts(pageId, 0, 50),
  });
  const summaryQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-cost-summary", pageId],
    queryFn: () => fetchPageCostSummary(pageId),
  });
  const failedQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-failed-products", pageId],
    queryFn: () => fetchFailedProducts(pageId, 0, 50),
  });
  useAuthGuard(pagesQ.error, accountQ.error, purchasesQ.error, costsQ.error, summaryQ.error, failedQ.error);

  function invalidateAll() {
    qc.invalidateQueries({ queryKey: ["page-account", pageId] });
    qc.invalidateQueries({ queryKey: ["page-purchases", pageId] });
    qc.invalidateQueries({ queryKey: ["page-cost-summary", pageId] });
    qc.invalidateQueries({ queryKey: ["page-failed-products", pageId] });
  }

  const acc = accountQ.data;
  const purchases = purchasesQ.data?.items ?? [];
  const costs = costsQ.data?.items ?? [];
  const summary = summaryQ.data;
  const failedProducts = failedQ.data?.items ?? [];
  const failedTotal = failedQ.data?.pagination?.count ?? 0;

  async function handleDeleteFailed(fpId) {
    logInfo("[PAGE ACCOUNTS] Deleting failed product row", { pageId, fpId });
    try {
      await deleteFailedProduct(pageId, fpId);
      logInfo("[PAGE ACCOUNTS] Failed product row deleted", { pageId, fpId });
      qc.invalidateQueries({ queryKey: ["page-failed-products", pageId] });
    } catch (err) {
      logError("[PAGE ACCOUNTS] Delete failed product row error", { pageId, fpId, error: err.message });
    }
  }

  async function handleClearFailed() {
    if (!confirm(`Delete all ${failedTotal} failed product row(s) for this page?`)) return;
    logInfo("[PAGE ACCOUNTS] Clearing all failed products", { pageId, count: failedTotal });
    try {
      await clearFailedProducts(pageId);
      logInfo("[PAGE ACCOUNTS] All failed products cleared", { pageId, count: failedTotal });
      qc.invalidateQueries({ queryKey: ["page-failed-products", pageId] });
    } catch (err) {
      logError("[PAGE ACCOUNTS] Clear failed products error", { pageId, error: err.message });
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Page Accounts</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Per-page server access, product slots, message balance, purchase history and cost logs.
          </p>
        </div>

        {/* Page selector */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6">
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
            Select page<span className="text-red-500 ml-0.5">*</span>
          </label>
          <select value={pageId} onChange={(e) => setPageId(e.target.value)}
            className="h-11 w-full max-w-md rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
            <option value="">— select a page —</option>
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.page_name || p.page_username || p.id}
              </option>
            ))}
          </select>
        </div>

        {!pageId && (
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Select a page above to view its account, purchases, and cost logs.
          </div>
        )}

        {pageId && accountQ.isLoading && (
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Loading account…
          </div>
        )}

        {pageId && acc && (
          <>
            {/* Account summary */}
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Account State</h3>
                <button
                  onClick={() => setShowPurchase(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Record Purchase
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Metric label="Product Slots" value={`${fmtN(acc.product_slots_remaining)} / ${fmtN(acc.product_slots_purchased)}`}
                  sub={`${fmtN(acc.product_slots_used)} used`} />
                <Metric label="Messages Available" value={fmtN(acc.messages_remaining)}
                  sub="Message balance" />
              </div>
            </div>

            {/* Cost summary */}
            {summary && (
              <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white/90 mb-4">Cost Summary (all-time, this page)</h3>
                <div className="grid grid-cols-3 gap-3">
                  <Metric label="Total Cost (BDT)" value={fmtBdt(summary.total_bdt)} />
                  <Metric label="Total Cost (USD)" value={`$${Number(summary.total_usd).toFixed(4)}`} />
                  <Metric label="Operations Logged" value={fmtN(summary.op_count)} />
                </div>
              </div>
            )}

            {/* Purchases */}
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="px-5 py-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Recent Purchases</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {["When", "SKU Type", "Amount", "Method", "Granted", "Ref", "Invoice"].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {purchases.length === 0 && (
                      <tr><td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">No purchases yet.</td></tr>
                    )}
                    {purchases.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300">{fmtDate(p.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300 capitalize">{p.sku_type.replaceAll("_", " ")}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm font-medium text-gray-800 dark:text-white/90">{fmtPrice(p.amount_paid_cents)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400 capitalize">{p.payment_method}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">
                          {p.granted_server_days > 0 && `${p.granted_server_days} days`}
                          {p.granted_product_slots > 0 && `${p.granted_product_slots} slots`}
                          {p.granted_messages > 0 && `${fmtN(p.granted_messages)} msgs`}
                        </td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-400 font-mono">{p.payment_ref || "—"}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm">
                          <button
                            onClick={async () => {
                              try { await downloadAdminInvoicePdf(pageId, p.id); }
                              catch (e) { logError("downloadAdminInvoicePdf", { err: e.message }); alert(e.message); }
                            }}
                            className="text-xs font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300"
                          >
                            Download PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Failed product uploads */}
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="px-5 py-4 sm:px-6 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
                    Failed Product Uploads
                    {failedTotal > 0 && (
                      <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400">
                        {failedTotal}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Product rows that failed at validation, enrichment, embedding, or storage. Nothing was silently lost — review here and fix / delete.
                  </p>
                </div>
                {failedTotal > 0 && (
                  <button
                    onClick={handleClearFailed}
                    className="h-9 rounded-lg border border-red-300 text-sm font-medium text-red-600 hover:bg-red-50 px-4 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {["When", "Product", "Stage", "Reason", ""].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {failedProducts.length === 0 && (
                      <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">
                        No failed rows for this page. Every product uploaded so far made it through.
                      </td></tr>
                    )}
                    {failedProducts.map((fp) => (
                      <tr key={fp.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">{fmtDate(fp.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-800 dark:text-white/90">
                          {fp.product_name || <span className="italic text-gray-400">(no name)</span>}
                          {fp.category && <span className="block text-xs text-gray-500 dark:text-gray-400">{fp.category}</span>}
                        </td>
                        <td className="px-5 py-3 sm:px-6 text-sm">
                          <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 capitalize">
                            {fp.stage}
                          </span>
                        </td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-600 dark:text-gray-400 max-w-md truncate" title={fp.reason}>{fp.reason}</td>
                        <td className="px-5 py-3 sm:px-6 text-right">
                          <button
                            onClick={() => handleDeleteFailed(fp.id)}
                            className="text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Cost logs */}
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="px-5 py-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Recent Cost Log Entries (page-wise)</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Every LLM / embedding call this page triggers gets logged here. Server infra cost is not yet included; it will roll up as a monthly line.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {["When", "Operation", "Model", "Tokens (in/out)", "Cost BDT", "Cost USD", "Endpoint"].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {costs.length === 0 && (
                      <tr><td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">No cost entries yet.</td></tr>
                    )}
                    {costs.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">{fmtDate(c.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm font-medium text-gray-700 dark:text-gray-300">{c.operation}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400 font-mono">{c.model || "—"}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">
                          {c.tokens_input || c.tokens_output ? `${c.tokens_input ?? 0}/${c.tokens_output ?? 0}` : "—"}
                        </td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-800 dark:text-white/90">{fmtBdt(c.cost_bdt)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">{c.cost_usd != null ? `$${Number(c.cost_usd).toFixed(6)}` : "—"}</td>
                        <td className="px-5 py-3 sm:px-6 text-xs text-gray-400 font-mono">{c.endpoint || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {showPurchase && pageId && (
        <PurchaseModal
          pageId={pageId}
          onClose={() => setShowPurchase(false)}
          onDone={() => { setShowPurchase(false); invalidateAll(); }}
        />
      )}
    </Layout>
  );
}
