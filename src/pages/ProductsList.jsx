import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import Pagination from "../components/Pagination";
import { fetchPageProducts } from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";

function ProductSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 space-y-4 animate-pulse shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
          </div>
          <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="space-y-2">
            <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProductsList() {
  usePageOwnerAuth();
  const queryClient = useQueryClient();

  const [offset, setOffset] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const limit = 20;

  const { data: products, isLoading } = useQuery({
    queryKey: ["page-products", offset],
    queryFn: () => fetchPageProducts(offset, limit),
  });

  const toggleProductSelection = (productId) => {
    const newSet = new Set(selectedProducts);
    if (newSet.has(productId)) {
      newSet.delete(productId);
    } else {
      newSet.add(productId);
    }
    setSelectedProducts(newSet);
  };

  const selectAllOnPage = () => {
    if (
      selectedProducts.size === products?.data?.length &&
      products?.data?.length > 0
    ) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(products?.data?.map((p) => p.id) || []));
    }
  };

  const isAllOnPageSelected =
    products?.data?.length > 0 &&
    products?.data?.every((p) => selectedProducts.has(p.id));

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-white/90 via-brand-50/70 to-indigo-100/60 backdrop-blur-xl shadow-xl shadow-slate-200/60 dark:border-white/10 dark:from-white/[0.07] dark:via-brand-500/[0.08] dark:to-indigo-500/[0.06] dark:shadow-black/30 p-5 sm:p-8 text-slate-900 dark:text-slate-900 dark:text-white">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 dark:bg-brand-500/20 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:text-brand-300 border border-brand-500/20 dark:border-brand-500/30 mb-3">
                Store Inventory
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                Live Products
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Products currently published, searchable by customers, and managed by your AI agent.
              </p>
            </div>
            <div>
              <a
                href="/shop/products/upload"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 text-slate-900 dark:text-white font-bold text-sm shadow-lg shadow-brand-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Upload New Items
              </a>
            </div>
          </div>
        </div>

        {/* Action Messages */}
        {actionMsg.text && (
          <div
            className={`p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 shadow-sm border ${
              actionMsg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/50"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current" />
            {actionMsg.text}
          </div>
        )}

        {isLoading ? (
          <ProductSkeletonGrid />
        ) : products?.data?.length === 0 ? (
          /* Empty State */
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-12 text-center shadow-xl shadow-slate-200/40 dark:shadow-none max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">No products found</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You haven't added any products to your catalog yet. Submit your product list or image uploads to publish.
            </p>
            <div className="pt-2">
              <a
                href="/shop/products/upload"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand-600 text-white font-bold text-sm shadow-md hover:bg-brand-500 transition-colors"
              >
                Submit First Product →
              </a>
            </div>
          </div>
        ) : (
          <>
            {/* Control & Selection Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input autoComplete="off"
                  type="checkbox"
                  checked={isAllOnPageSelected}
                  onChange={selectAllOnPage}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-brand-600 focus:ring-brand-500 accent-brand-600"
                />
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Select all on this page ({products?.data?.length})
                </span>
              </label>

              {selectedProducts.size > 0 && (
                <div className="flex items-center gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-500/10 px-3 py-1 rounded-full">
                    {selectedProducts.size} Selected
                  </span>
                  <button
                    onClick={() => {
                      /* Archive Handler Hooked Here */
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-bold rounded-xl border border-amber-500/20 transition-colors"
                  >
                    <span>⏸️</span> Archive Selected
                  </button>
                </div>
              )}
            </div>

            {/* Product Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {products?.data?.map((product) => {
                const isSelected = selectedProducts.has(product.id);
                return (
                  <div
                    key={product.id}
                    className={`group relative overflow-hidden rounded-3xl border transition-all duration-300 flex flex-col justify-between ${
                      isSelected
                        ? "border-brand-500 bg-brand-500/[0.03] dark:bg-brand-500/[0.08] shadow-lg shadow-brand-500/10 ring-2 ring-brand-500"
                        : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xl hover:shadow-slate-200/40 dark:hover:shadow-none"
                    }`}
                  >
                    {/* Top Selection Strip */}
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/40">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input autoComplete="off"
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleProductSelection(product.id)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-brand-600 focus:ring-brand-500 accent-brand-600"
                        />
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {isSelected ? "Selected" : "Select"}
                        </span>
                      </label>

                      {product.normalization_status && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            product.normalization_status === "ok"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/50"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              product.normalization_status === "ok"
                                ? "bg-emerald-500"
                                : "bg-amber-500 animate-pulse"
                            }`}
                          />
                          {product.normalization_status === "ok"
                            ? "Enriched"
                            : "Processing"}
                        </span>
                      )}
                    </div>

                    {/* Main Content */}
                    <div className="p-5 space-y-3 flex-1">
                      <div className="space-y-1">
                        {product.category && (
                          <span className="inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {product.category}
                          </span>
                        )}
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                          {product.product_name}
                        </h3>
                      </div>

                      {product.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                      )}
                    </div>

                    {/* Card Footer */}
                    <div className="px-5 py-3.5 bg-slate-50/50 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                      {product.price ? (
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {product.price}{" "}
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            BDT
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Price unset</span>
                      )}

                      {product.stock !== undefined && (
                        <span className="font-semibold text-slate-600 dark:text-slate-400">
                          Stock:{" "}
                          <strong className="text-slate-900 dark:text-white font-bold">
                            {product.stock}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="pt-4">
              <Pagination
                currentPage={offset / limit + 1}
                hasPrev={offset > 0}
                hasNext={!!products?.data && products.data.length >= limit}
                onPageChange={(p) => setOffset(Math.max(0, (p - 1) * limit))}
              />
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}