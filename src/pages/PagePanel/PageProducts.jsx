import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import KebabMenu from "../../components/KebabMenu";
import Pagination from "../../components/Pagination";
import { ConfirmModal } from "../../components/Modal";
import { StatusBadge } from "../../components/Badge";
import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import ProductCode from "../../components/ProductCode";
import { usePageProducts, useDeletePageProduct, useUpdatePageProduct } from "../../hooks/usePageProducts";
import { PRODUCT_REVIEW_STATUS_MAP } from "../../constants/statusMaps";
import { updateProductSelling, fetchMySubscription } from "../../api";

const SELLING_OPTIONS = [
  { value: "continue", label: "Continue" },
  { value: "hold", label: "Hold" },
];

const SELLING_FILTERS = [
  { key: "all", label: "All" },
  { key: "continue", label: "Selling" },
  { key: "hold", label: "On hold" },
];

const PAGE_SIZE = 20;

function StatCard({ label, value, dot, loading, icon }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 sm:p-6 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">{label}</p>
        {icon && <span className="hidden sm:inline text-xl opacity-80">{icon}</span>}
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {loading ? (
            <span className="inline-block w-16 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : (
            value ?? 0
          )}
        </p>
        {dot && <span className={`h-2.5 w-2.5 rounded-full ${dot} ring-4 ring-slate-100 dark:ring-slate-800/50`} />}
      </div>
    </div>
  );
}

function SkeletonRows({ cols = 6, rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-slate-100 dark:border-slate-800/80">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className="px-6 py-4">
          <span className="inline-block h-4 w-full max-w-[120px] rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

function ProductStatusBadge({ status }) {
  return <StatusBadge value={status} statusMap={PRODUCT_REVIEW_STATUS_MAP} />;
}

function StockBadge({ stock }) {
  if (stock === undefined || stock === null) return <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold">—</span>;
  if (stock === 0) {
    return (
      <span className="inline-flex items-center text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50">
        0 • Stock out
      </span>
    );
  }
  if (stock <= 10) {
    return (
      <span className="inline-flex items-center text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
        {stock} units • Low
      </span>
    );
  }
  return <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{stock} units</span>;
}

export default function PageProducts() {
  const navigate = useNavigate();
  usePageOwnerAuth();

  const { products, isLoading: loading, invalidate } = usePageProducts();
  const deleteProduct = useDeletePageProduct();
  const { data: subscription } = useQuery({
    queryKey: ["my_subscription"],
    queryFn: fetchMySubscription,
  });
  const canDelete = !!subscription?.delete_button_enabled;
  const updateProduct = useUpdatePageProduct();

  const [search, setSearch] = useState("");
  const [sellingFilter, setSellingFilter] = useState("all");
  const [holdTarget, setHoldTarget] = useState(null);
  const [holding, setHolding] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ price: "", discount_price: "", stock: "", post_link: "" });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState(null);

  const openEdit = (product) => {
    setEditTarget(product);
    setEditForm({
      price: product.price ?? "",
      discount_price: product.discount_price ?? "",
      stock: product.stock ?? "",
      post_link: product.post_link ?? "",
    });
    setEditError(null);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    if (editForm.stock === "" || editForm.stock === null || Number(editForm.stock) < 0 || !Number.isInteger(Number(editForm.stock))) {
      setEditError("Quantity is required — a whole number, 0 or more.");
      return;
    }
    const patch = {};
    if (editForm.price !== "" && editForm.price !== null) patch.price = Number(editForm.price);
    if (editForm.discount_price !== "" && editForm.discount_price !== null) patch.discount_price = Number(editForm.discount_price);
    patch.stock = Number(editForm.stock);
    if (editForm.post_link && editForm.post_link.trim()) patch.post_link = editForm.post_link.trim();

    const effectivePrice = patch.price ?? editTarget.price;
    const effectiveDiscount = patch.discount_price ?? editTarget.discount_price;
    if (effectiveDiscount != null && effectivePrice != null && Number(effectiveDiscount) >= Number(effectivePrice)) {
      setEditError("Discount price must be less than the regular price");
      return;
    }

    setSaving(true);
    setEditError(null);
    try {
      const result = await updateProduct(editTarget.id, patch);
      const promoted = result?.data?.promoted_preorders ?? 0;
      const notified = result?.data?.notified_customers ?? 0;
      const suffix = (promoted > 0 ? ` ${promoted} pending order(s) promoted to review.` : "")
        + (notified > 0 ? ` ${notified} waiting customer(s) told it's back in stock.` : "");
      setEditTarget(null);
      setActionMsg({ type: "success", text: `✅ Updated "${editTarget.product_name}".${suffix}` });
      invalidate();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const applySelling = async (product, saleStatus) => {
    try {
      const result = await updateProductSelling(product.id, saleStatus);
      const notified = result?.notified_customers ?? 0;
      setActionMsg({
        type: "success",
        text: saleStatus === "hold"
          ? `⏸️ "${product.product_name}" is on hold — customers and the bot won't see it.`
          : `✅ "${product.product_name}" is selling again.${notified > 0 ? ` ${notified} waiting customer(s) notified.` : ""}`,
      });
      invalidate();
    } catch (err) {
      setActionMsg({ type: "error", text: err.message });
    }
  };

  // Hold asks first (it hides the product from customers); Continue applies directly.
  const handleSellingChange = (product, saleStatus) => {
    if (saleStatus === (product.sale_status || "continue")) return;
    if (saleStatus === "hold") setHoldTarget(product);
    else applySelling(product, saleStatus);
  };

  const handleHoldConfirm = async () => {
    if (!holdTarget) return;
    setHolding(true);
    await applySelling(holdTarget, "hold");
    setHolding(false);
    setHoldTarget(null);
  };

  const isHeld = (p) => (p.sale_status || "continue") === "hold";
  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || p.product_name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
    const matchesSelling = sellingFilter === "all" || (sellingFilter === "hold" ? isHeld(p) : !isHeld(p));
    return matchesSearch && matchesSelling;
  });
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = {
    total: products.length,
    live: products.filter((p) => p.review_status === "live").length,
    continue: products.filter((p) => !isHeld(p)).length,
    hold: products.filter(isHeld).length,
  };

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionMsg(null);
    const name = deleteTarget.product_name;
    try {
      await deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
      setActionMsg({ type: "success", text: `✅ "${name}" deleted successfully.` });
      invalidate();
    } catch (err) {
      setActionMsg({ type: "error", text: `❌ ${err.message}` });
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleteProduct, invalidate]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Page Hero Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-8 text-white shadow-2xl">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3.5 py-1 text-xs font-semibold text-brand-300 border border-brand-500/30 mb-3">
                Catalog Inventory
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                My Products
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                View, search, and update live items published on your storefront.
              </p>
            </div>
            <button
              onClick={() => navigate("/page/upload")}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500 active:scale-[0.98] transition-all"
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
          <StatCard label="Total Products" value={counts.total} dot="bg-indigo-500" loading={loading} icon="📦" />
          <StatCard label="Live Products" value={counts.live} dot="bg-emerald-500" loading={loading} icon="🚀" />
          <StatCard label="On Hold" value={counts.hold} dot="bg-amber-500" loading={loading} icon="⏸️" />
        </div>

        {/* Products Table Container */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>📋</span> Product Catalog
              {!loading && (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                  {filtered.length} {filtered.length === 1 ? "item" : "items"}
                </span>
              )}
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-1">
              {SELLING_FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => { setSellingFilter(f.key); setPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    sellingFilter === f.key
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  {f.label} <span className="ml-0.5 opacity-60">{f.key === "all" ? counts.total : counts[f.key]}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <span className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input autoComplete="off"
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search name, category..."
                autoComplete="off"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all placeholder:text-slate-400"
              />
            </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-b-3xl">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  {["Product", "Price", "Stock", "Selling", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-3">
                      <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {loading ? (
                  <SkeletonRows cols={6} rows={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                      {search
                        ? `No products match "${search}".`
                        : sellingFilter === "hold"
                        ? "No products on hold."
                        : 'No products found. Click "Upload Product" to get started.'}
                    </td>
                  </tr>
                ) : (
                  paginated.map((product) => (
                    <tr key={product.id} className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors ${isHeld(product) ? "bg-amber-50/40 dark:bg-amber-950/10" : ""}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="shrink-0 w-9 h-9 rounded-2xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200/50 dark:border-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H2.25c-.621 0-1.125.504-1.125 1.125v1.625c0 .621.504 1.125 1.125 1.125Z" />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <p className={`text-xs font-bold truncate max-w-xs ${isHeld(product) ? "text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"}`}><ProductCode code={product.code} className="mr-1.5" />{product.product_name}</p>
                            {isHeld(product) && (
                              <span className="mt-0.5 inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                                On hold
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {product.price != null ? `৳${parseFloat(product.price).toFixed(0)}` : "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <StockBadge stock={product.stock} />
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={product.sale_status || "continue"}
                          onChange={(e) => handleSellingChange(product, e.target.value)}
                          title="Hold hides the product from customers and the bot until you continue it"
                          className={`text-xs font-bold rounded-xl border px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${
                            isHeld(product)
                              ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
                              : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-900 dark:text-white"
                          }`}
                        >
                          {SELLING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <ProductStatusBadge status={product.review_status} />
                      </td>
                      <td className="px-6 py-4">
                        <KebabMenu items={[
                          { label: "View", onClick: () => setSelectedProduct(product) },
                          { label: "Edit", onClick: () => openEdit(product) },
                          ...(canDelete ? ["divider", { label: "Delete", onClick: () => setDeleteTarget(product), disabled: deleting, danger: true }] : []),
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      </div>

      {/* Product Details View Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <h2 className="text-base font-black text-slate-900 dark:text-white leading-tight">{selectedProduct.product_name}</h2>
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

      {/* Safe-edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Edit Live Product</h3>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[280px] mt-0.5">
                  {editTarget.product_name}
                </p>
              </div>
              <button
                onClick={() => setEditTarget(null)}
                disabled={saving}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors disabled:opacity-40"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-extrabold flex items-center gap-1.5">
                <span>💡</span> Safe Field Updates
              </p>
              <p className="leading-relaxed opacity-90">
                Only price, discount, stock, and post link are editable directly. Changing title or description requires deleting and re-uploading to re-generate AI search embeddings.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Price (BDT)</label>
                <input autoComplete="off"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Discount Price (BDT)</label>
                <input autoComplete="off"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.discount_price}
                  onChange={(e) => setEditForm({ ...editForm, discount_price: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Quantity (units) <span className="text-rose-500">*</span></label>
                <input autoComplete="off"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={editForm.stock}
                  onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
                {editTarget.pending_order_qty > 0 && editTarget.next_refill_qty != null && (
                  <p className="text-[10px] mt-1 font-bold text-rose-600 dark:text-rose-400">
                    Refill {editTarget.next_refill_qty} to fulfill the next pending order ({editTarget.pending_order_qty} unit(s) queued).
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Post Link (URL)</label>
                <input autoComplete="off"
                  type="url"
                  value={editForm.post_link}
                  onChange={(e) => setEditForm({ ...editForm, post_link: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
            </div>

            {editError && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{editError}</p>}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setEditTarget(null)}
                disabled={saving}
                className="flex-1 py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                disabled={saving}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold shadow-md shadow-brand-600/20 transition-all disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}