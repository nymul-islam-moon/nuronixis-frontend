import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import ViewModal, { ViewButton } from "../../components/ViewModal";
import {
  fetchPages,
  fetchPageAccount, fetchPagePurchases, fetchPageCostSummary,
  downloadAdminInvoicePdf,
  fetchFailedProducts, deleteFailedProduct, clearFailedProducts,
} from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert } from "../../components/Alert";
import { logInfo, logWarn, logError } from "../../logger";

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
  halted: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  grace:  "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  inactive: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
  new:    "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
  messages_depleted: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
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

/* ── Main page ── */
export default function PageAccounts() {
  const qc = useQueryClient();
  const [pageId, setPageId] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [viewPurchase, setViewPurchase] = useState(null);
  const [viewFailed, setViewFailed] = useState(null);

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
  useAuthGuard(pagesQ.error, accountQ.error, purchasesQ.error, summaryQ.error, failedQ.error);

  function invalidateAll() {
    qc.invalidateQueries({ queryKey: ["page-account", pageId] });
    qc.invalidateQueries({ queryKey: ["page-purchases", pageId] });
    qc.invalidateQueries({ queryKey: ["page-cost-summary", pageId] });
    qc.invalidateQueries({ queryKey: ["page-failed-products", pageId] });
  }

  const acc = accountQ.data;
  const purchases = purchasesQ.data?.items ?? [];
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

  const clearFailed = useConfirmAction(async () => {
    logInfo("[PAGE ACCOUNTS] Clearing all failed products", { pageId, count: failedTotal });
    try {
      await clearFailedProducts(pageId);
    } catch (err) {
      logError("[PAGE ACCOUNTS] Clear failed products error", { pageId, error: err.message });
      throw err;
    }
    logInfo("[PAGE ACCOUNTS] All failed products cleared", { pageId, count: failedTotal });
    qc.invalidateQueries({ queryKey: ["page-failed-products", pageId] });
  });

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Page Accounts</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Per-page server access, product slots, message balance, purchase history and cost summary.
          </p>
        </div>

        <ErrorAlert message={actionError} />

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
            Select a page above to view its account, purchases, and cost summary.
          </div>
        )}

        {pageId && accountQ.isLoading && (
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Loading account…
          </div>
        )}

        {pageId && acc && (
          <>
            {/* Subscription (S6.M10 / M17) */}
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Subscription</h3>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    Current BundlePack + subscription state (S6.M10 · Appendix F).
                  </p>
                </div>
                <button
                  onClick={() => setAssignOpen(true)}
                  className="h-9 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Assign Bundle Pack
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Metric label="Plan" value={acc.bundle_pack_name || "—"}
                  sub={acc.bundle_pack_code ? `code: ${acc.bundle_pack_code}` : "no plan assigned"} />
                <Metric label="State" value={<StatusChip status={acc.subscription_state} />} />
                <Metric label="Server paid until" value={fmtDate(acc.server_paid_until)}
                  sub={acc.grace_days_remaining != null ? `${acc.grace_days_remaining} grace day(s) left` : null} />
                <Metric label="Selected products" value={acc.selected_products ?? "—"}
                  sub="slider value at last assignment" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Metric label="Product Slots" value={`${fmtN(acc.product_slots_remaining)} / ${fmtN(acc.product_slots_purchased)}`}
                  sub={`${fmtN(acc.product_slots_used)} used`} />
                <Metric label="Messages Available" value={fmtN(acc.messages_remaining)}
                  sub="Message balance" />
                <Metric label="Catalog status" value={<StatusChip status={acc.catalog_status} />} />
              </div>
            </div>

            {/* Cost summary — current subscription period */}
            {summary && (
              <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 sm:p-6">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Cost Summary (current subscription period)</h3>
                {!summary.subscription_period_id ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">No active subscription period for this page yet.</p>
                ) : (
                  <>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                      Resets when a new subscription period starts. Use this to check whether the assigned plan price covers actual LLM/embedding cost.
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Metric label="Total Cost (BDT)" value={fmtBdt(summary.total_cost_bdt)}
                        sub={`$${Number(summary.total_cost_usd).toFixed(4)}`} />
                      <Metric label="Products Priced" value={fmtN(summary.product_count)} />
                      <Metric label="Avg Cost / Product" value={summary.avg_cost_bdt != null ? fmtBdt(summary.avg_cost_bdt) : "—"}
                        sub={summary.avg_cost_usd != null ? `$${Number(summary.avg_cost_usd).toFixed(4)}` : null} />
                      <Metric label="Max Cost (single product)" value={summary.max_cost_bdt != null ? fmtBdt(summary.max_cost_bdt) : "—"}
                        sub={summary.max_product_id ? `product ${summary.max_product_id.slice(0, 8)}…` : null} />
                      <Metric label="Min Cost (single product)" value={summary.min_cost_bdt != null ? fmtBdt(summary.min_cost_bdt) : "—"}
                        sub={summary.min_product_id ? `product ${summary.min_product_id.slice(0, 8)}…` : null} />
                    </div>
                  </>
                )}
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
                      {["When", "SKU Type", "Amount", ""].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {purchases.length === 0 && (
                      <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400">No purchases yet.</td></tr>
                    )}
                    {purchases.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300">{fmtDate(p.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-700 dark:text-gray-300 capitalize">{p.sku_type.replaceAll("_", " ")}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm font-medium text-gray-800 dark:text-white/90">{fmtPrice(p.amount_paid_cents)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-right whitespace-nowrap space-x-3">
                          <ViewButton onClick={() => setViewPurchase(p)} />
                          <button
                            onClick={async () => {
                              setActionError(null);
                              try { await downloadAdminInvoicePdf(pageId, p.id); }
                              catch (e) { logError("downloadAdminInvoicePdf", { err: e.message }); setActionError(`Invoice download failed: ${e.message}`); }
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
                    onClick={() => clearFailed.open()}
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
                      {["When", "Product", "Stage", ""].map((h) => (
                        <th key={h} className="px-5 py-3 sm:px-6 text-left">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {failedProducts.length === 0 && (
                      <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400">
                        No failed rows for this page. Every product uploaded so far made it through.
                      </td></tr>
                    )}
                    {failedProducts.map((fp) => (
                      <tr key={fp.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-500 dark:text-gray-400">{fmtDate(fp.created_at)}</td>
                        <td className="px-5 py-3 sm:px-6 text-sm text-gray-800 dark:text-white/90">
                          {fp.product_name || <span className="italic text-gray-400">(no name)</span>}
                        </td>
                        <td className="px-5 py-3 sm:px-6 text-sm">
                          <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 capitalize">
                            {fp.stage}
                          </span>
                        </td>
                        <td className="px-5 py-3 sm:px-6 text-right whitespace-nowrap space-x-3">
                          <ViewButton onClick={() => setViewFailed(fp)} />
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

          </>
        )}
      </div>
      {assignOpen && pageId && (
        <AssignSubscriptionModal
          pageId={pageId}
          pageName={pages.find((p) => p.id === pageId)?.page_name || pages.find((p) => p.id === pageId)?.page_username}
          onClose={() => setAssignOpen(false)}
          onSuccess={() => {
            invalidateAll();
          }}
        />
      )}

      <ConfirmModal
        {...clearFailed.modalProps}
        title="Clear Failed Products"
        confirmText="Delete All"
        message={`Delete all ${failedTotal} failed product row(s) for this page?`}
      />
      {viewPurchase && (
        <ViewModal
          title={viewPurchase.sku_type.replaceAll("_", " ")}
          subtitle={viewPurchase.id}
          onClose={() => setViewPurchase(null)}
          fields={[
            { label: "When", value: fmtDate(viewPurchase.created_at) },
            { label: "Amount", value: fmtPrice(viewPurchase.amount_paid_cents) },
            { label: "Method", value: <span className="capitalize">{viewPurchase.payment_method}</span> },
            { label: "Server days", value: viewPurchase.granted_server_days > 0 ? `${viewPurchase.granted_server_days} days` : null },
            { label: "Product slots", value: viewPurchase.granted_product_slots > 0 ? viewPurchase.granted_product_slots : null },
            { label: "Messages", value: viewPurchase.granted_messages > 0 ? fmtN(viewPurchase.granted_messages) : null },
            { label: "Payment ref", value: viewPurchase.payment_ref && <span className="font-mono">{viewPurchase.payment_ref}</span> },
          ]}
        />
      )}
      {viewFailed && (
        <ViewModal
          title={viewFailed.product_name || "(no name)"}
          onClose={() => setViewFailed(null)}
          fields={[
            { label: "When", value: fmtDate(viewFailed.created_at) },
            { label: "Category", value: viewFailed.category },
            { label: "Stage", value: <span className="capitalize">{viewFailed.stage}</span> },
            { label: "Reason", value: <span className="whitespace-pre-wrap">{viewFailed.reason}</span> },
          ]}
        />
      )}
    </Layout>
  );
}
