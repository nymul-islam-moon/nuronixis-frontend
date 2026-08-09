import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import { fetchPageProducts } from "../api";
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
                        <KebabMenu items={[
                          { label: "View Details", onClick: () => console.log("View", product.id) },
                          "divider",
                          ...(["draft", "rejected"].includes(product.submission_status)
                            ? [{ label: "Edit", onClick: () => navigate(`/page/upload?edit=${product.id}`) }]
                            : []),
                          ...(["draft", "rejected"].includes(product.submission_status)
                            ? [{ label: "Delete", onClick: () => console.log("Delete", product.id), danger: true }]
                            : []),
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
