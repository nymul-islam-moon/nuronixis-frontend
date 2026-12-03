import PagePicker from "../../components/PagePicker";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import ViewModal from "../../components/ViewModal";
import DataTable from "../../components/DataTable";
import { useServerTable } from "../../hooks/useServerTable";
import KebabMenu from "../../components/KebabMenu";
import {
  fetchPageAccount, fetchPageCostSummary, fetchList,
  downloadAdminInvoicePdf,
  deleteFailedProduct, clearFailedProducts,
} from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert } from "../../components/Alert";
import { logInfo, logError } from "../../logger";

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
  const linkedPage = useSearchParams()[0].get("page") || "";    // opened from a notification: that Page
  const [pageId, setPageId] = useState(linkedPage);
  useEffect(() => { if (linkedPage) setPageId(linkedPage); }, [linkedPage]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [viewPurchase, setViewPurchase] = useState(null);
  const [viewFailed, setViewFailed] = useState(null);

  const [pageName, setPageName] = useState("");

  const accountQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-account", pageId],
    queryFn: () => fetchPageAccount(pageId),
  });
  // Purchases and failed rows: a page of each at a time, searched on the server.
  const purchasesT = useServerTable({
    name: `admin-purchases:${pageId}`, enabled: !!pageId, urlSync: false,
    fetcher: (params, opts) => fetchList(`/api/admin/pages/${pageId}/purchases`, params, opts),
    defaults: { sort: "created_at", order: "desc" },
  });
  const summaryQ = useQuery({
    enabled: !!pageId,
    queryKey: ["page-cost-summary", pageId],
    queryFn: () => fetchPageCostSummary(pageId),
  });
  const failedT = useServerTable({
    name: `admin-failed-products:${pageId}`, enabled: !!pageId, urlSync: false,
    fetcher: (params, opts) => fetchList(`/api/admin/pages/${pageId}/failed-products`, params, opts),
    defaults: { sort: "created_at", order: "desc" },
  });
  useAuthGuard(pagesQ.error, accountQ.error, summaryQ.error);

  function invalidateAll() {
    qc.invalidateQueries({ queryKey: ["page-account", pageId] });
    purchasesT.refresh();
    qc.invalidateQueries({ queryKey: ["page-cost-summary", pageId] });
    failedT.refresh();
  }

  const acc = accountQ.data;
  const summary = summaryQ.data;
  const failedTotal = failedT.total;

  async function handleDeleteFailed(fpId) {
    logInfo("[PAGE ACCOUNTS] Deleting failed product row", { pageId, fpId });
    try {
      await deleteFailedProduct(pageId, fpId);
      logInfo("[PAGE ACCOUNTS] Failed product row deleted", { pageId, fpId });
      failedT.refresh();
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
    failedT.refresh();
  });

  const purchaseColumns = [
    { key: "when", header: "When", sort: "created_at", render: (p) => <span className="text-gray-700 dark:text-gray-300">{fmtDate(p.created_at)}</span> },
    { key: "sku", header: "SKU Type", render: (p) => <span className="capitalize text-gray-700 dark:text-gray-300">{p.sku_type.replaceAll("_", " ")}</span> },
    { key: "amount", header: "Amount", sort: "amount", render: (p) => <span className="font-medium text-gray-800 dark:text-white/90">{fmtPrice(p.amount_paid_cents)}</span> },
    { key: "actions", header: "", className: "text-right", render: (p) => (
      <KebabMenu items={[
        { label: "View", onClick: () => setViewPurchase(p) },
        { label: "Download PDF", onClick: async () => {
          setActionError(null);
          try { await downloadAdminInvoicePdf(pageId, p.id); }
          catch (e) { logError("downloadAdminInvoicePdf", { err: e.message }); setActionError(`Invoice download failed: ${e.message}`); }
        } },
      ]} />
    ) },
  ];
  const failedColumns = [
    { key: "when", header: "When", sort: "created_at", render: (fp) => <span className="text-gray-500 dark:text-gray-400">{fmtDate(fp.created_at)}</span> },
    { key: "name", header: "Product", sort: "product_name", firstOrder: "asc", render: (fp) => (
      <span className="text-gray-800 dark:text-white/90">{fp.product_name || <span className="italic text-gray-400">(no name)</span>}</span>
    ) },
    { key: "stage", header: "Stage", render: (fp) => (
      <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 capitalize">{fp.stage}</span>
    ) },
    { key: "actions", header: "", className: "text-right", render: (fp) => (
      <KebabMenu items={[
        { label: "View", onClick: () => setViewFailed(fp) },
        "divider",
        { label: "Delete", onClick: () => handleDeleteFailed(fp.id), danger: true },
      ]} />
    ) },
  ];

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
          <PagePicker className="max-w-md" value={pageId} placeholder="Search for a page…"
            onChange={(pg) => { setPageId(pg?.id || ""); setPageName(pg?.page_name || pg?.page_username || ""); }} />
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
            <DataTable
              table={purchasesT} columns={purchaseColumns} title="Purchases" searchPlaceholder="Search reference, note, method…"
              empty={{ title: "No purchases yet." }}
            />

            {/* Failed product uploads */}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Failed product uploads: rows that failed at validation, enrichment, embedding, or storage. Nothing was silently lost; review here and fix or delete.
            </p>
            <DataTable
              table={failedT} columns={failedColumns} title="Failed Product Uploads" searchPlaceholder="Search product, category, stage…"
              empty={{ title: "No failed rows for this page.", body: "Every product uploaded so far made it through." }}
              toolbar={failedTotal > 0 ? (
                <button onClick={() => clearFailed.open()}
                  className="h-10 rounded-2xl border border-red-300 text-xs font-bold text-red-600 hover:bg-red-50 px-4 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10">
                  Clear All
                </button>
              ) : null}
            />

          </>
        )}
      </div>
      {assignOpen && pageId && (
        <AssignSubscriptionModal
          pageId={pageId}
          pageName={pageName}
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
