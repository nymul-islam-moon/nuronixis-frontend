import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import { fetchPageProducts } from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";
import { logInfo, logWarn, logError } from "../logger";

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

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function StatusBadge({ status }) {
  const statusConfig = {
    live: { bg: "bg-emerald-50", text: "text-emerald-700", darkBg: "dark:bg-emerald-500/15", darkText: "dark:text-emerald-400", label: "Live" },
    draft: { bg: "bg-gray-50", text: "text-gray-700", darkBg: "dark:bg-gray-500/15", darkText: "dark:text-gray-400", label: "Draft" },
    submitted_for_review: { bg: "bg-blue-50", text: "text-blue-700", darkBg: "dark:bg-blue-500/15", darkText: "dark:text-blue-400", label: "Pending Review" },
    under_review: { bg: "bg-blue-50", text: "text-blue-700", darkBg: "dark:bg-blue-500/15", darkText: "dark:text-blue-400", label: "Under Review" },
    approved: { bg: "bg-purple-50", text: "text-purple-700", darkBg: "dark:bg-purple-500/15", darkText: "dark:text-purple-400", label: "Approved" },
    enriching: { bg: "bg-orange-50", text: "text-orange-700", darkBg: "dark:bg-orange-500/15", darkText: "dark:text-orange-400", label: "Processing" },
    rejected: { bg: "bg-red-50", text: "text-red-700", darkBg: "dark:bg-red-500/15", darkText: "dark:text-red-400", label: "Rejected" },
  };
  const config = statusConfig[status] || statusConfig.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full ${config.bg} ${config.text} ${config.darkBg} ${config.darkText}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "currentColor" }} />
      {config.label}
    </span>
  );
}

export default function PageProducts() {
  const navigate = useNavigate();
  usePageOwnerAuth();
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const productsQ = useQuery({
    queryKey: ["page-products"],
    queryFn: () => fetchPageProducts(0, 1000)
  });

  const products = productsQ.data?.data?.items ?? [];
  const loading = productsQ.isLoading;

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.product_name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
  });

  const counts = {
    total: products.length,
    live: products.filter((p) => p.submission_status === "live").length,
  };

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionMsg(null);
    logInfo("[PAGE PRODUCTS] Delete confirmed", { productId: deleteTarget.id, name: deleteTarget.product_name });
    try {
      const res = await deletePageProduct(deleteTarget.id);
      const jobId = res?.data?.job_id;
      if (!jobId) throw new Error("No job ID returned");
      logInfo("[PAGE PRODUCTS] Delete job started", { jobId, productId: deleteTarget.id });
      setDeleteTarget(null);

      pollPageJobProgress(
        jobId,
        () => {},
        (data) => {
          const ok = data.final_status === "completed" || data.status === "completed";
          const msg = ok
            ? `✅ "${deleteTarget.product_name}" deleted successfully.`
            : `❌ Delete failed: ${data.error_message || "Unknown error"}`;
          if (ok) {
            logInfo("[PAGE PRODUCTS] Delete job completed", { jobId, product: deleteTarget.product_name });
          } else {
            logError("[PAGE PRODUCTS] Delete job failed", { jobId, error: data.error_message });
          }
          setActionMsg({ type: ok ? "success" : "error", text: msg });
          setDeleting(false);
          queryClient.invalidateQueries({ queryKey: ["page-products"] });
        },
        (err) => {
          logError("[PAGE PRODUCTS] Delete polling error", { jobId, error: err.message });
          setActionMsg({ type: "error", text: `❌ Delete failed: ${err.message}` });
          setDeleting(false);
        },
      );
    } catch (err) {
      logError("[PAGE PRODUCTS] Delete request failed", { productId: deleteTarget.id, error: err.message });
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
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">View and manage all your uploaded products.</p>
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

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Total Products" value={counts.total} dot="bg-blue-500" loading={loading} />
          <StatCard label="Live Products" value={counts.live} dot="bg-emerald-500" loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Table header: title + search */}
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
                      {/* Product name */}
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center">
                            <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H2.25c-.621 0-1.125.504-1.125 1.125v1.625c0 .621.504 1.125 1.125 1.125Z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90">{product.product_name}</p>
                          </div>
                        </div>
                      </td>
                      {/* Category */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-600 dark:text-gray-300">{product.category || "—"}</span>
                      </td>
                      {/* Price */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                          {product.price ? `৳${parseFloat(product.price).toFixed(0)}` : "—"}
                        </span>
                      </td>
                      {/* Stock */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {product.stock !== undefined ? `${product.stock} units` : "—"}
                        </span>
                      </td>
                      {/* Status */}
                      <td className="px-5 py-4 sm:px-6">
                        <StatusBadge status={product.submission_status} />
                      </td>
                      {/* Actions */}
                      <td className="px-5 py-4 sm:px-6">
                        <button
                          onClick={() => setSelectedProduct(product)}
                          className="px-3 py-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-medium transition-colors"
                        >
                          View Details
                        </button>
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
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{selectedProduct.product_name}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Product ID: {selectedProduct.id.slice(0, 8)}...</p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Status Badge */}
            <div>
              <StatusBadge status={selectedProduct.submission_status} />
            </div>

            {/* Product Info */}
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
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Discount Price</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">৳{parseFloat(selectedProduct.discount_price).toFixed(0)}</p>
                </div>
              )}
              {selectedProduct.stock !== undefined && (
                <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Stock</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedProduct.stock} units</p>
                </div>
              )}
            </div>

            {/* Description */}
            {selectedProduct.description && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Description</p>
                <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">{selectedProduct.description}</p>
              </div>
            )}

            {/* Post Link */}
            {selectedProduct.post_link && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Post Link</p>
                <a
                  href={selectedProduct.post_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 dark:text-blue-400 hover:underline break-all"
                >
                  {selectedProduct.post_link}
                </a>
              </div>
            )}

            {/* Enriched Metadata (if live) */}
            {selectedProduct.enriched_metadata && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Enriched Data</p>
                <div className="space-y-2 text-xs">
                  {selectedProduct.enriched_metadata.synonyms_english && (
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">English Synonyms:</p>
                      <p className="text-gray-600 dark:text-gray-400">{selectedProduct.enriched_metadata.synonyms_english.join(", ")}</p>
                    </div>
                  )}
                  {selectedProduct.enriched_metadata.synonyms_bangla && selectedProduct.enriched_metadata.synonyms_bangla.length > 0 && (
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">Bangla Synonyms:</p>
                      <p className="text-gray-600 dark:text-gray-400">{selectedProduct.enriched_metadata.synonyms_bangla.join(", ")}</p>
                    </div>
                  )}
                  {selectedProduct.enriched_metadata.use_cases && selectedProduct.enriched_metadata.use_cases.length > 0 && (
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">Use Cases:</p>
                      <p className="text-gray-600 dark:text-gray-400">{selectedProduct.enriched_metadata.use_cases.join(", ")}</p>
                    </div>
                  )}
                  {selectedProduct.enriched_metadata.keywords && selectedProduct.enriched_metadata.keywords.length > 0 && (
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">Keywords:</p>
                      <p className="text-gray-600 dark:text-gray-400">{selectedProduct.enriched_metadata.keywords.join(", ")}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Cost & Tokens (if enriched) */}
            {selectedProduct.cost_usd && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 bg-blue-50 dark:bg-blue-500/10 p-3 rounded-lg">
                <p className="text-xs font-medium text-blue-900 dark:text-blue-100">💰 Processing Cost: ${selectedProduct.cost_usd.toFixed(4)} USD / ৳{selectedProduct.cost_bdt.toFixed(0)} BDT</p>
              </div>
            )}

            {/* Close Button */}
            <button
              onClick={() => setSelectedProduct(null)}
              className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}
