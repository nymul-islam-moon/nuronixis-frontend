import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchAdminProducts, fetchProductCostSummary, bulkProductAction } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function AdminProductsList() {
  useAuthGuard("admin");
  const queryClient = useQueryClient();

  const [selectedPageId, setSelectedPageId] = useState(null);
  const [offset, setOffset] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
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
    if (selectedProducts.size === products?.data?.length && products?.data?.length > 0) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(products?.data?.map(p => p.id) || []));
    }
  };

  // S3.M2 — one call for delete/activate/deactivate; reports per-id results.
  const runBulk = async (action, confirmPrompt) => {
    if (selectedProducts.size === 0) return;
    if (confirmPrompt && !window.confirm(confirmPrompt.replace("{n}", selectedProducts.size))) return;
    setActionMsg({ type: "", text: "" });
    try {
      const result = await bulkProductAction(action, Array.from(selectedProducts));
      setActionMsg({
        type: result.failed_count > 0 ? "warn" : "success",
        text: `✅ ${result.succeeded_count} succeeded, ${result.failed_count} failed.`,
      });
      setSelectedProducts(new Set());
      queryClient.invalidateQueries({ queryKey: ["admin-products", selectedPageId] });
      queryClient.invalidateQueries({ queryKey: ["cost-summary", selectedPageId] });
    } catch (err) {
      setActionMsg({ type: "error", text: `❌ ${err.message || "Bulk action failed."}` });
    }
  };

  const handleBulkDelete    = () => runBulk("delete",    "Delete {n} product(s)? This cannot be undone.");
  const handleBulkActivate  = () => runBulk("activate");
  const handleBulkDeactivate = () => runBulk("deactivate");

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

            {/* Bulk Actions */}
            {selectedProducts.size > 0 && (
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4 flex flex-wrap items-center gap-3">
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  {selectedProducts.size} product{selectedProducts.size !== 1 ? 's' : ''} selected
                </p>
                <div className="ml-auto flex flex-wrap gap-2">
                  <button
                    onClick={handleBulkActivate}
                    className="px-3 py-1.5 bg-white dark:bg-gray-900 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition"
                  >
                    Activate (stock=1)
                  </button>
                  <button
                    onClick={handleBulkDeactivate}
                    className="px-3 py-1.5 bg-white dark:bg-gray-900 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition"
                  >
                    Deactivate (stock=0)
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}

            {actionMsg.text && (
              <div
                className={`p-4 rounded-lg text-sm ${
                  actionMsg.type === "success"
                    ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                }`}
              >
                {actionMsg.text}
              </div>
            )}

            {/* Products Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={
                            selectedProducts.size > 0 &&
                            products?.data?.every(p => selectedProducts.has(p.id))
                          }
                          onChange={selectAllOnPage}
                          className="w-4 h-4 rounded border-gray-300 text-brand-600"
                        />
                      </th>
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
                        <td colSpan="8" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                      </tr>
                    ) : products?.data?.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="px-6 py-8 text-center text-gray-500">No products yet</td>
                      </tr>
                    ) : (
                      products?.data?.map((product) => (
                        <tr
                          key={product.id}
                          className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                            selectedProducts.has(product.id)
                              ? "bg-blue-50 dark:bg-blue-500/10"
                              : ""
                          }`}
                        >
                          <td className="px-4 py-4">
                            <input
                              type="checkbox"
                              checked={selectedProducts.has(product.id)}
                              onChange={() => toggleProductSelection(product.id)}
                              className="w-4 h-4 rounded border-gray-300 text-brand-600"
                            />
                          </td>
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
