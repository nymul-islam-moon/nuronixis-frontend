import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPageProducts, deletePageProduct, pollPageJobProgress, updateLiveProductSafeFields } from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";

function StatCard({ label, value, dot, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
        {loading
          ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          : value ?? 0}
      </p>
      {dot && <span className={`mt-2 inline-block w-1.5 h-1.5 rounded-full ${dot}`} />}
    </div>
  );
}

function SkeletonRows({ cols = 6, rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className="px-5 py-4 sm:px-6">
          <span className="inline-block h-4 w-full max-w-[120px] rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

function StatusBadge({ status }) {
  const cfg = {
    live:      { cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400", label: "Live" },
    enriching: { cls: "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400",     label: "Processing" },
    rejected:  { cls: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",                label: "Rejected" },
    draft:     { cls: "bg-gray-50 text-gray-700 dark:bg-gray-500/15 dark:text-gray-400",            label: "Draft" },
  };
  const { cls, label } = cfg[status] || cfg.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "currentColor" }} />
      {label}
    </span>
  );
}

function StockBadge({ stock }) {
  if (stock === undefined || stock === null) return <span className="text-sm text-gray-400">—</span>;
  if (stock === 0) return <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400">Out of Stock</span>;
  if (stock <= 10) return <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400">{stock} units · Low</span>;
  return <span className="text-sm text-gray-600 dark:text-gray-300">{stock} units</span>;
}

function DeleteConfirmModal({ product, onConfirm, onCancel, deleting }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-sm w-full mx-4 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 dark:bg-red-500/15 flex items-center justify-center">
            <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Delete Product</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">This cannot be undone</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">{product.product_name}</span>? It will be permanently removed from your catalog and will no longer be searchable by customers.
        </p>
        <div className="flex gap-3 pt-1">
          <button
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {deleting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Deleting…
              </>
            ) : "Delete Product"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PageProducts() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  usePageOwnerAuth();

  const [search, setSearch] = useState("");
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
    setSaving(true);
    setEditError(null);
    const patch = {};
    if (editForm.price !== "" && editForm.price !== null) patch.price = Number(editForm.price);
    if (editForm.discount_price !== "" && editForm.discount_price !== null) patch.discount_price = Number(editForm.discount_price);
    if (editForm.stock !== "" && editForm.stock !== null) patch.stock = Number(editForm.stock);
    if (editForm.post_link && editForm.post_link.trim()) patch.post_link = editForm.post_link.trim();
    try {
      await updateLiveProductSafeFields(editTarget.id, patch);
      await queryClient.invalidateQueries({ queryKey: ["page-products"] });
      setEditTarget(null);
      setActionMsg({ type: "success", text: `✅ Updated "${editTarget.product_name}"` });
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const productsQ = useQuery({
    queryKey: ["page-products"],
    queryFn: () => fetchPageProducts(0, 1000),
  });

  const products = productsQ.data?.data?.items ?? [];
  const loading = productsQ.isLoading;

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.product_name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
  });

  const counts = {
    total: products.length,
    live: products.filter((p) => p.normalization_status === "ok").length,
  };

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionMsg(null);
    try {
      const res = await deletePageProduct(deleteTarget.id);
      const jobId = res?.data?.job_id;
      if (!jobId) throw new Error("No job ID returned");

      setDeleteTarget(null);

      pollPageJobProgress(
        jobId,
        () => {},
        (data) => {
          const ok = data.final_status === "completed" || data.status === "completed";
          setActionMsg({
            type: ok ? "success" : "error",
            text: ok
              ? `✅ "${deleteTarget.product_name}" deleted successfully.`
              : `❌ Delete failed: ${data.error_message || "Unknown error"}`,
          });
          setDeleting(false);
          queryClient.invalidateQueries({ queryKey: ["page-products"] });
        },
        (err) => {
          setActionMsg({ type: "error", text: `❌ Delete failed: ${err.message}` });
          setDeleting(false);
        },
      );
    } catch (err) {
      setActionMsg({ type: "error", text: `❌ ${err.message}` });
      setDeleting(false);
    }
  }, [deleteTarget, queryClient]);

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">My Products</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">View and manage all your live products.</p>
          </div>
          <button
            onClick={() => navigate("/page/upload")}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Upload Product
          </button>
        </div>

        {/* Action message */}
        {actionMsg && (
          <div className={`rounded-xl px-4 py-3 text-sm font-medium ${actionMsg.type === "success" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400" : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400"}`}>
            {actionMsg.text}
            <button onClick={() => setActionMsg(null)} className="ml-3 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Total Products" value={counts.total} dot="bg-blue-500" loading={loading} />
          <StatCard label="Live Products" value={counts.live} dot="bg-emerald-500" loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Product List
              {!loading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {filtered.length} {filtered.length === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            <div className="relative w-full sm:w-64">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product name, category…"
                autoComplete="off"
                className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-300 focus:ring-[3px] focus:ring-blue-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-blue-800"
              />
            </div>
          </div>

          <div className="max-w-full overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Product", "Category", "Price", "Stock", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={6} rows={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search
                        ? `No products match "${search}".`
                        : 'No products yet. Click "Upload Product" to add one.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center">
                            <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H2.25c-.621 0-1.125.504-1.125 1.125v1.625c0 .621.504 1.125 1.125 1.125Z" />
                            </svg>
                          </div>
                          <p className="text-sm font-medium text-gray-800 dark:text-white/90">{product.product_name}</p>
                        </div>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-600 dark:text-gray-300">{product.category || "—"}</span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                          {product.price ? `৳${parseFloat(product.price).toFixed(0)}` : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <StockBadge stock={product.stock} />
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <StatusBadge status={product.normalization_status === "ok" ? "live" : product.normalization_status === "partial" ? "enriching" : product.normalization_status === "failed" ? "rejected" : "draft"} />
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedProduct(product)}
                            className="px-3 py-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-medium transition-colors"
                          >
                            View
                          </button>
                          <button
                            onClick={() => openEdit(product)}
                            className="px-3 py-1.5 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-500/20 text-xs font-medium transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(product)}
                            disabled={deleting}
                            className="px-3 py-1.5 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20 text-xs font-medium transition-colors disabled:opacity-40"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Product Details Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto mx-4 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{selectedProduct.product_name}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">ID: {selectedProduct.id.slice(0, 8)}…</p>
              </div>
              <button onClick={() => setSelectedProduct(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <StatusBadge status={selectedProduct.normalization_status === "ok" ? "live" : selectedProduct.normalization_status === "partial" ? "enriching" : selectedProduct.normalization_status === "failed" ? "rejected" : "draft"} />

            <div className="grid grid-cols-2 gap-3">
              {selectedProduct.category && (
                <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Category</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{selectedProduct.category}</p>
                </div>
              )}
              {selectedProduct.price && (
                <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Price</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">৳{parseFloat(selectedProduct.price).toFixed(0)}</p>
                </div>
              )}
              {selectedProduct.discount_price && (
                <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Discount</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">৳{parseFloat(selectedProduct.discount_price).toFixed(0)}</p>
                </div>
              )}
              <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Stock</p>
                <StockBadge stock={selectedProduct.stock} />
              </div>
            </div>

            {selectedProduct.description && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Description</p>
                <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">{selectedProduct.description}</p>
              </div>
            )}

            {selectedProduct.post_link && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Post Link</p>
                <a href={selectedProduct.post_link} target="_blank" rel="noopener noreferrer"
                  className="text-sm text-blue-600 dark:text-blue-400 hover:underline break-all">
                  {selectedProduct.post_link}
                </a>
              </div>
            )}

            {selectedProduct.enriched_metadata && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Enriched Data</p>
                <div className="space-y-2 text-xs">
                  {selectedProduct.enriched_metadata.keywords?.length > 0 && (
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">Keywords:</p>
                      <p className="text-gray-600 dark:text-gray-400">{selectedProduct.enriched_metadata.keywords.join(", ")}</p>
                    </div>
                  )}
                  {selectedProduct.enriched_metadata.use_cases?.length > 0 && (
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">Use Cases:</p>
                      <p className="text-gray-600 dark:text-gray-400">{selectedProduct.enriched_metadata.use_cases.join(", ")}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button onClick={() => setSelectedProduct(null)}
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition-colors">
                Close
              </button>
              <button
                onClick={() => { setSelectedProduct(null); setDeleteTarget(selectedProduct); }}
                className="px-4 py-2.5 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20 font-medium text-sm transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteConfirmModal
          product={deleteTarget}
          deleting={deleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Safe-edit modal — only fields that don't feed the search vectors */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit product</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate max-w-[280px]">{editTarget.product_name}</p>
              </div>
              <button
                onClick={() => setEditTarget(null)}
                disabled={saving}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors disabled:opacity-40"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-gray-800 rounded-lg p-3">
              Only price, discount, stock, and post link are editable here — those fields don't affect search relevance.
              To change name, category, or description, delete this product and re-upload it (a fresh enrichment run is required).
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Price (BDT)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Discount price (BDT)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.discount_price}
                  onChange={(e) => setEditForm({ ...editForm, discount_price: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Stock (units)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editForm.stock}
                  onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Post link (URL)</label>
                <input
                  type="url"
                  value={editForm.post_link}
                  onChange={(e) => setEditForm({ ...editForm, post_link: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {editError && (
              <p className="text-xs text-red-600 dark:text-red-400">{editError}</p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setEditTarget(null)}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
