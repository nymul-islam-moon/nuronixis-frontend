import { ProductStatusBadge } from "../PageProductsParts";
import { StockBadge } from "../PageProductsParts";

export default function ProductDetailsModal({ d }) {
  const { canDelete, selectedProduct, setSelectedProduct, setDeleteTarget, isHeld } = d;
  return (
    <>
{/* Product Details View Modal */}
{selectedProduct && (
  <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in">
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
      <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">{selectedProduct.product_name}</h2>
          <p className="text-[10px] font-mono font-bold text-slate-400">ID: {selectedProduct.id}</p>
        </div>
        <button
          onClick={() => setSelectedProduct(null)}
          className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <ProductStatusBadge status={selectedProduct.review_status} />
        {isHeld(selectedProduct) ? (
          <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
            ⏸️ On hold — hidden from customers
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
            Selling
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        {selectedProduct.category && (
          <div className="bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Category</p>
            <p className="font-bold text-slate-900 dark:text-white truncate">{selectedProduct.category}</p>
          </div>
        )}
        {selectedProduct.price && (
          <div className="bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Price</p>
            <p className="font-bold text-slate-900 dark:text-white">৳{parseFloat(selectedProduct.price).toFixed(0)}</p>
          </div>
        )}
        {selectedProduct.discount_price && (
          <div className="bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Discount Price</p>
            <p className="font-bold text-slate-900 dark:text-white">৳{parseFloat(selectedProduct.discount_price).toFixed(0)}</p>
          </div>
        )}
        <div className="bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Stock</p>
          <StockBadge stock={selectedProduct.stock} />
          {selectedProduct.pending_order_qty > 0 && selectedProduct.next_refill_qty != null && (
            <p className="text-[10px] mt-1.5 font-bold text-rose-600 dark:text-rose-400">
              Pending: {selectedProduct.pending_order_qty} · Refill {selectedProduct.next_refill_qty} to fulfill the next order.
            </p>
          )}
        </div>
        <div className="bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Pending Orders</p>
          <p className="font-bold text-slate-900 dark:text-white">{selectedProduct.pending_order_qty || 0}</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Sold</p>
          <p className="font-bold text-slate-900 dark:text-white">{selectedProduct.sold_count ?? 0}</p>
        </div>
      </div>

      {selectedProduct.description && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Description</p>
          <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 leading-relaxed">
            {selectedProduct.description}
          </p>
        </div>
      )}

      {selectedProduct.post_link && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Post Link</p>
          <a
            href={selectedProduct.post_link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline break-all block"
          >
            {selectedProduct.post_link}
          </a>
        </div>
      )}

      {selectedProduct.enriched_metadata && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
          <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Enriched AI Metadata</p>
          <div className="space-y-2 text-xs">
            {selectedProduct.enriched_metadata.keywords?.length > 0 && (
              <div className="bg-purple-50/50 dark:bg-purple-950/30 p-3 rounded-2xl border border-purple-200/50 dark:border-purple-800/40">
                <p className="font-extrabold text-purple-900 dark:text-purple-300 text-[11px] mb-1">Keywords</p>
                <p className="text-purple-800 dark:text-purple-200 font-medium">{selectedProduct.enriched_metadata.keywords.join(", ")}</p>
              </div>
            )}
            {selectedProduct.enriched_metadata.use_cases?.length > 0 && (
              <div className="bg-indigo-50/50 dark:bg-indigo-950/30 p-3 rounded-2xl border border-indigo-200/50 dark:border-indigo-800/40">
                <p className="font-extrabold text-indigo-900 dark:text-indigo-300 text-[11px] mb-1">Use Cases</p>
                <p className="text-indigo-800 dark:text-indigo-200 font-medium">{selectedProduct.enriched_metadata.use_cases.join(", ")}</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          onClick={() => setSelectedProduct(null)}
          className="flex-1 py-2.5 px-4 bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs rounded-2xl transition-all shadow-md active:scale-[0.98]"
        >
          Close
        </button>
        {canDelete && (
          <button
            onClick={() => {
              setSelectedProduct(null);
              setDeleteTarget(selectedProduct);
            }}
            className="py-2.5 px-4 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-extrabold text-xs rounded-2xl border border-rose-200 dark:border-rose-800/50 transition-all"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  </div>
)}
    </>
  );
}
