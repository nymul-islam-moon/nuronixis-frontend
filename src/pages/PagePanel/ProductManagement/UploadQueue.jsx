import { StatusBadge } from "../../../components/Badge";
import { PRODUCT_REVIEW_STATUS_MAP } from "../../../constants/statusMaps";
import ProductCode from "../../../components/ProductCode";
import Pagination from "../../../components/Pagination";

function ProductStatusBadge({ status }) {
  return <StatusBadge value={status} statusMap={PRODUCT_REVIEW_STATUS_MAP} />;
}

export default function UploadQueue({ d }) {
  const { statusFilter, setStatusFilter, page, setPage, PER_PAGE, sendingAll, products, tableProducts, statusCounts, filtered, paginated, pendingProducts, overPlan, canSend, handleEdit, productDelete, handleSendForReview, handleSendAllForReview } = d;
  return (
    <>
  {/* Product list */}
  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-gray-100 dark:border-gray-800">
      <h2 className="text-lg font-bold text-gray-800 dark:text-white">
        Upload Queue
        {tableProducts.length > 0 && (
          <span className="ml-2 text-sm font-normal text-gray-400">({tableProducts.length} in queue)</span>
        )}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        {/* Status filter tabs — live products never appear here */}
        {[
          { key: "all", label: `All (${statusCounts.all || 0})` },
          { key: "pending", label: `Pending (${statusCounts.pending || 0})` },
          { key: "submitted", label: `In Review (${statusCounts.submitted || 0})` },
          { key: "rejected", label: `Rejected (${statusCounts.rejected || 0})` },
          { key: "failed", label: `Failed (${statusCounts.failed || 0})` },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setStatusFilter(key); setPage(1); }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === key
                ? "bg-blue-600 text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
        {/* Send all pending button */}
        {pendingProducts.length > 0 && (
          <button
            onClick={handleSendAllForReview}
            disabled={sendingAll || overPlan}
            title={overPlan ? "More products are waiting than your plan has free slots" : undefined}
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors"
          >
            {sendingAll ? "Submitting…" : `Send All Pending (${pendingProducts.length})`}
          </button>
        )}
      </div>
    </div>

    {false ? (
      <div className="p-10 text-center text-sm text-gray-400">Loading…</div>
    ) : tableProducts.length === 0 ? (
      <div className="p-10 text-center text-sm text-gray-400">
        {products.length > 0
          ? "All your products are live — nothing left in the upload queue."
          : "No products yet. Add your first product above or import a CSV."}
      </div>
    ) : filtered.length === 0 ? (
      <div className="p-8 text-center text-sm text-gray-400">No products match this filter.</div>
    ) : (
      <>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {paginated.map((product) => (
            <div key={product.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <ProductCode code={product.code} />
                  <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                    {product.product_name}
                  </span>
                  <ProductStatusBadge status={product.review_status} />
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-gray-400 dark:text-gray-500">
                  {product.category && <span>📂 {product.category}</span>}
                  {product.price != null && (
                    <span>৳ {Number(product.price).toLocaleString()}{product.discount_price ? ` → ${Number(product.discount_price).toLocaleString()}` : ""}</span>
                  )}
                  {product.stock != null && <span>📦 {product.stock} in stock</span>}
                </div>
                {product.review_status === "rejected" && product.rejection_reason && (
                  <div className="mt-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50">
                    <p className="text-xs text-rose-700 dark:text-rose-400">
                      <span className="font-semibold">Rejected: </span>{product.rejection_reason}
                    </p>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap sm:flex-nowrap gap-2 flex-shrink-0">
                {product.review_status === "pending" && (
                  <>
                    <button
                      onClick={() => handleSendForReview(product)}
                      disabled={!canSend(product)}
                      title={!canSend(product) ? "No free product slot on your plan" : undefined}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
                    >
                      Send for Review
                    </button>
                    <button
                      onClick={() => handleEdit(product)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => productDelete.open(product)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      Delete
                    </button>
                  </>
                )}
                {product.review_status === "rejected" && (
                  <>
                    <button
                      onClick={() => handleEdit(product)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Edit & Resubmit
                    </button>
                    <button
                      onClick={() => productDelete.open(product)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      Delete
                    </button>
                  </>
                )}
                {product.post_link && (
                  <a
                    href={product.post_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    Post ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PER_PAGE}
          onPageChange={setPage}
        />
      </>
    )}
  </div>
    </>
  );
}
