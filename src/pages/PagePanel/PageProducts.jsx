import { useNavigate } from "react-router-dom";
import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import { StatCard } from "./PageProductsParts";
import Layout from "../../components/Layout";
import { ConfirmModal } from "../../components/Modal";
import ProductsTableCard from "./PageProducts/ProductsTableCard";
import ProductDetailsModal from "./PageProducts/ProductDetailsModal";
import EditProductModal from "./PageProducts/EditProductModal";
import { usePageProductsScreen } from "../../hooks/usePageProductsScreen";

export default function PageProducts() {
  const navigate = useNavigate();
  usePageOwnerAuth();
  const d = usePageProductsScreen();
  const { loading, holdTarget, setHoldTarget, holding, deleteTarget, setDeleteTarget, deleting, actionMsg, setActionMsg, handleHoldConfirm, productCounts, handleDeleteConfirm } = d;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Page Hero Header */}
        <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-white/90 via-brand-50/70 to-indigo-100/60 backdrop-blur-xl shadow-xl shadow-slate-200/60 dark:border-white/10 dark:from-white/[0.07] dark:via-brand-500/[0.08] dark:to-indigo-500/[0.06] dark:shadow-black/30 p-5 sm:p-8 text-slate-900 dark:text-slate-900 dark:text-white">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 dark:bg-brand-500/20 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:text-brand-300 border border-brand-500/20 dark:border-brand-500/30 mb-3">
                Catalog Inventory
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                My Products
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                View, search, and update live items published on your storefront.
              </p>
            </div>
            <button
              onClick={() => navigate("/shop/products/upload")}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-xs font-bold text-slate-900 dark:text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500 active:scale-[0.98] transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Upload Product
            </button>
          </div>
        </div>

        {/* Action Message Alert */}
        {actionMsg && (
          <div
            className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between border shadow-sm ${
              actionMsg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50"
            }`}
          >
            <span>{actionMsg.text}</span>
            <button
              onClick={() => setActionMsg(null)}
              className="px-2 py-0.5 rounded-lg text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
            >
              ✕
            </button>
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-5">
          <StatCard label="Total Products" value={productCounts.total} dot="bg-indigo-500" loading={loading} icon="📦" />
          <StatCard label="Live Products" value={productCounts.live} dot="bg-emerald-500" loading={loading} icon="🚀" />
          <StatCard label="On Hold" value={productCounts.hold} dot="bg-amber-500" loading={loading} icon="⏸️" />
        </div>

      <ProductsTableCard d={d} />
      </div>

      <ProductDetailsModal d={d} />

      {/* Hold Confirmation Modal */}
      <ConfirmModal
        isOpen={!!holdTarget}
        onClose={() => { if (!holding) setHoldTarget(null); }}
        onConfirm={handleHoldConfirm}
        loading={holding}
        tone="warning"
        title="Put product on hold"
        subtitle="You can continue selling it any time"
        confirmText="Put on hold"
        loadingText="Saving…"
        message={holdTarget && (
          <>
            <strong className="text-slate-900 dark:text-white font-bold">{holdTarget.product_name}</strong> will be hidden from
            customers and the bot (search, name, post link and cart) until you set it back to Continue. It keeps its slot and
            AI data, so continuing costs nothing. Existing orders are not affected.
            {holdTarget.pending_order_qty > 0 && (
              <span className="mt-2 block font-bold text-amber-700 dark:text-amber-300">
                {holdTarget.pending_order_qty} unit(s) are on pending pre-orders — those orders stay and still need to be fulfilled.
              </span>
            )}
          </>
        )}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => { if (!deleting) setDeleteTarget(null); }}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Product"
        confirmText="Delete Product"
        message={deleteTarget && (
          <>Are you sure you want to delete <strong className="text-slate-900 dark:text-white font-bold">{deleteTarget.product_name}</strong>? It will be permanently removed from your catalog and search indices.</>
        )}
      />

      <EditProductModal d={d} />
    </Layout>
  );
}
