import { StatusBadge } from "../../../components/Badge";
import { PRODUCT_REVIEW_STATUS_MAP } from "../../../constants/statusMaps";
import ProductCode from "../../../components/ProductCode";
import Pagination from "../../../components/Pagination";
import { valueLabel } from "../../../utils/productGroups";

const CHIP_TONE = {
  pending: "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300",
  submitted: "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300",
  processing: "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300",
  live: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300",
  failed: "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300",
};
const btn = "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors";

function priceText(rows) {
  const prices = rows.map((r) => r.discount_price ?? r.price).filter((p) => p != null).map(Number);
  if (!prices.length) return null;
  const lo = Math.min(...prices), hi = Math.max(...prices);
  return lo === hi ? `৳ ${lo.toLocaleString()}` : `৳ ${lo.toLocaleString()} – ${hi.toLocaleString()}`;
}

function ProductRow({ group, likeName, canSend, onSend, onEdit, onDelete }) {
  const variantRows = group.rows.filter((r) => Object.keys(r.variant_attrs || {}).length);
  const pending = group.statuses.pending || 0;
  const editable = group.rows.some((r) => ["pending", "rejected", "failed"].includes(r.review_status));
  const deletable = group.rows.some((r) => r.review_status !== "live" && r.review_status !== "processing");
  const rejected = group.rows.filter((r) => r.review_status === "rejected" && r.rejection_reason);
  const stock = group.rows.reduce((n, r) => n + (Number(r.stock) || 0), 0);
  const link = group.rows.find((r) => r.post_link)?.post_link;
  const price = priceText(group.rows);
  return (
    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4" data-testid="product-group">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <ProductCode code={group.code} />
          <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">{group.name}</span>
          {variantRows.length > 0 && (
            <span className="text-xs text-gray-400">· {variantRows.length} variant{variantRows.length !== 1 ? "s" : ""}</span>
          )}
          {Object.entries(group.statuses).map(([s, n]) => (
            <span key={s} className="inline-flex items-center gap-1">
              <StatusBadge value={s} statusMap={PRODUCT_REVIEW_STATUS_MAP} />
              {group.rows.length > 1 && <span className="text-[11px] text-gray-400">×{n}</span>}
            </span>
          ))}
        </div>
        {variantRows.length > 0 && (
          <div className="flex flex-wrap gap-1.5 my-2">
            {variantRows.map((r) => (
              <span key={r.id} title={`${r.review_status}${r.stock != null ? ` · ${r.stock} in stock` : ""}`}
                className={`px-2 py-0.5 rounded-lg text-xs font-medium ${CHIP_TONE[r.review_status] || CHIP_TONE.pending}`}>
                {valueLabel(r)}
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-3 text-xs text-gray-400 dark:text-gray-500">
          {group.rows[0].category && <span>📂 {group.rows[0].category}</span>}
          {price && <span>{price}</span>}
          <span>📦 {stock} in stock</span>
        </div>
        {likeName && (
          <div className="mt-2 flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50" data-testid="look-alike">
            <span className="text-xs text-amber-700 dark:text-amber-400">
              Looks like <strong>{likeName}</strong>. If it is the same product, give it the same name so it counts as one product.
            </span>
            {editable && (
              <button onClick={() => onEdit(likeName)} className={`${btn} bg-amber-600 hover:bg-amber-700 text-white`}>Fix name</button>
            )}
          </div>
        )}
        {rejected.map((r) => (
          <div key={r.id} className="mt-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50">
            <p className="text-xs text-rose-700 dark:text-rose-400">
              <span className="font-semibold">Rejected{variantRows.length ? ` (${valueLabel(r)})` : ""}: </span>{r.rejection_reason}
            </p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap sm:flex-nowrap gap-2 flex-shrink-0">
        {pending > 0 && (
          <button onClick={onSend} disabled={!canSend}
            title={!canSend ? "No free product slot on your plan" : undefined}
            className={`${btn} bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white`}>
            Send for Review
          </button>
        )}
        {editable && (
          <button onClick={() => onEdit(null)}
            className={`${btn} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800`}>
            {group.statuses.rejected ? "Edit & Resubmit" : "Edit"}
          </button>
        )}
        {deletable && (
          <button onClick={onDelete} className={`${btn} text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30`}>
            Delete
          </button>
        )}
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer"
            className={`${btn} border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800`}>
            Post ↗
          </a>
        )}
      </div>
    </div>
  );
}

export default function UploadQueue({ d }) {
  const { table, statusFilter, setStatusFilter, sendingAll, pendingCount, overPlan, canSend, handleSendAllForReview, queueGroups, likeNames, groupStatusCounts, setEditGroup, groupDelete, handleSendGroup } = d;
  const rowCount = queueGroups.reduce((n, g) => n + g.rows.length, 0);
  return (
    <>
  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-gray-100 dark:border-gray-800">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Upload Queue
        {table.total > 0 && (
          <span className="ml-2 text-sm font-normal text-gray-400" data-testid="queue-count">
            ({table.total} product{table.total !== 1 ? "s" : ""}{table.total > queueGroups.length ? ` · showing ${queueGroups.length}` : ` · ${rowCount} variant${rowCount !== 1 ? "s" : ""}`})
          </span>
        )}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: `All (${groupStatusCounts.all || 0})` },
          { key: "pending", label: `Pending (${groupStatusCounts.pending || 0})` },
          { key: "submitted", label: `In Review (${groupStatusCounts.submitted || 0})` },
          { key: "rejected", label: `Rejected (${groupStatusCounts.rejected || 0})` },
          { key: "failed", label: `Failed (${groupStatusCounts.failed || 0})` },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setStatusFilter(key)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === key
                ? "bg-blue-600 text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
        <input type="search" autoComplete="off" aria-label="Search products" value={table.search} onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Search name, option, category or code…"
          className="h-8 w-56 rounded-lg border border-gray-200 bg-transparent px-3 text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:text-white" />
        {pendingCount > 0 && (
          <button
            onClick={handleSendAllForReview}
            disabled={sendingAll || overPlan}
            title={overPlan ? "More products are waiting than your plan has free slots" : undefined}
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors"
          >
            {sendingAll ? "Submitting…" : `Send All Pending (${pendingCount})`}
          </button>
        )}
      </div>
    </div>

    {table.isLoading ? (
      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        {[0, 1, 2].map((i) => <div key={i} className="p-5"><div className="h-14 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" /></div>)}
      </div>
    ) : table.error ? (
      <div className="p-8 text-center text-sm text-rose-500">{table.error.message} <button onClick={table.retry} className="ml-2 underline">Retry</button></div>
    ) : queueGroups.length === 0 ? (
      <div className="p-10 text-center text-sm text-gray-400">
        {table.q || statusFilter !== "all"
          ? "No products match this search or filter."
          : "No products waiting. Add your first product above or import a CSV; products that are live are in My Products."}
      </div>
    ) : (
      <>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {queueGroups.map((group) => (
            <ProductRow
              key={group.key}
              group={group}
              likeName={likeNames[group.key]}
              canSend={canSend(group)}
              onSend={() => handleSendGroup(group)}
              onEdit={(suggestedName) => setEditGroup({ group, suggestedName })}
              onDelete={() => groupDelete.open(group)}
            />
          ))}
        </div>
        <Pagination currentPage={table.page} totalItems={table.total} pageSize={table.pageSize} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />
      </>
    )}
  </div>
    </>
  );
}
