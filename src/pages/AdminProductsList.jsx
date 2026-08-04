import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchAdminProducts, fetchProductCostSummary } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function AdminProductsList() {
  useAuthGuard("admin");

  const [selectedPageId, setSelectedPageId] = useState(null);
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const { data: pages, isLoading: pagesLoading } = useQuery({
    queryKey: ["pages"],
    queryFn: fetchPages
  });

  // Set first page as default
  useEffect(() => {
    if (pages?.data?.length && !selectedPageId) {
      setSelectedPageId(pages.data[0].id);
    }
  }, [pages, selectedPageId]);

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ["admin-products", selectedPageId, offset],
    queryFn: () => selectedPageId ? fetchAdminProducts(selectedPageId, offset, limit) : null,
    enabled: !!selectedPageId
  });

  const { data: costSummary } = useQuery({
    queryKey: ["cost-summary", selectedPageId],
    queryFn: () => selectedPageId ? fetchProductCostSummary(selectedPageId) : null,
    enabled: !!selectedPageId
  });

  const selectedPage = pages?.data?.find(p => p.id === selectedPageId);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">💰 Products & Costs</h1>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Page Selector */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6 sticky top-8">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Pages</h2>

              {pagesLoading ? (
                <div className="text-gray-500">Loading...</div>
              ) : (
                <div className="space-y-2">
                  {pages?.data?.map((page) => (
                    <button
                      key={page.id}
                      onClick={() => {
                        setSelectedPageId(page.id);
                        setOffset(0);
                      }}
                      className={`w-full text-left p-3 rounded-lg border transition ${
                        selectedPageId === page.id
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-500/20"
                          : "border-gray-200 dark:border-gray-800 hover:border-gray-300"
                      }`}
                    >
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{page.page_name || "Unnamed"}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{page.page_username}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Products & Cost Summary */}
          <div className="lg:col-span-3 space-y-6">
            {selectedPage && costSummary?.data && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Products</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{costSummary.data.total_products}</p>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Cost (USD)</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">${costSummary.data.total_cost_usd.toFixed(2)}</p>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Cost (BDT)</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">৳{costSummary.data.total_cost_bdt.toFixed(0)}</p>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Avg Cost/Product</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">${costSummary.data.avg_cost_per_product_usd.toFixed(3)}</p>
                </div>
              </div>
            )}

            {/* Products Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Product</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Category</th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">Price</th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">Stock</th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-green-600 dark:text-green-400">Cost (USD)</th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-green-600 dark:text-green-400">Cost (BDT)</th>
                      <th className="px-6 py-3 text-center text-sm font-semibold text-gray-900 dark:text-white">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {productsLoading ? (
                      <tr>
                        <td colSpan="7" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                      </tr>
                    ) : products?.data?.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="px-6 py-8 text-center text-gray-500">No products yet</td>
                      </tr>
                    ) : (
                      products?.data?.map((product) => (
                        <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{product.product_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{product.category || "—"}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400 text-right">{product.price ? `${product.price} BDT` : "—"}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400 text-right">{product.stock ?? "—"}</td>
                          <td className="px-6 py-4 text-sm font-medium text-green-600 dark:text-green-400 text-right">
                            ${(product.cost_usd || 0).toFixed(4)}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-green-600 dark:text-green-400 text-right">
                            ৳{(product.cost_bdt || 0).toFixed(0)}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`text-xs px-2 py-1 rounded ${
                              product.normalization_status === "ok"
                                ? "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                            }`}>
                              {product.normalization_status === "ok" ? "✓" : "⏳"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {products?.data?.length > 0 && (
                <div className="flex justify-center gap-2 p-4 border-t border-gray-200 dark:border-gray-800">
                  <button
                    onClick={() => setOffset(Math.max(0, offset - limit))}
                    disabled={offset === 0}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg disabled:opacity-50"
                  >
                    ← Previous
                  </button>
                  <span className="px-4 py-2 text-gray-600 dark:text-gray-400">
                    Page {offset / limit + 1}
                  </span>
                  <button
                    onClick={() => setOffset(offset + limit)}
                    disabled={products.data.length < limit}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg disabled:opacity-50"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
