import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import { fetchPages, fetchAdminProducts, fetchProductCostSummary, bulkProductAction } from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ConfirmModal } from "../../components/Modal";
import ViewModal from "../../components/ViewModal";
import KebabMenu from "../../components/KebabMenu";

export default function AdminProductsList() {
  const queryClient = useQueryClient();

  const [selectedPageId, setSelectedPageId] = useState(null);
  const [offset, setOffset] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [viewProduct, setViewProduct] = useState(null);
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const limit = 20;

  const { data: pages, isLoading: pagesLoading, error: pagesError } = useQuery({
    queryKey: ["pages"],
    queryFn: fetchPages
  });
  useAuthGuard(pagesError);

  // Set first page as default
  useEffect(() => {
    if (pages?.items?.length && !selectedPageId) {
      setSelectedPageId(pages.items[0].id);
    }
  }, [pages, selectedPageId]);

  const { data: products, isLoading: productsLoading, isError: productsIsError, error: productsError } = useQuery({
    queryKey: ["admin-products", selectedPageId, offset],
    queryFn: () => selectedPageId ? fetchAdminProducts(selectedPageId, offset, limit) : null,
    enabled: !!selectedPageId
  });

  const { data: costSummary } = useQuery({
    queryKey: ["cost-summary", selectedPageId],
    queryFn: () => selectedPageId ? fetchProductCostSummary(selectedPageId) : null,
    enabled: !!selectedPageId
  });

  const selectedPage = pages?.items?.find(p => p.id === selectedPageId);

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
  const runBulk = async (action) => {
    if (selectedProducts.size === 0) return;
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

  const bulkDelete = useConfirmAction(() => runBulk("delete"));
  const handleBulkDelete    = () => { if (selectedProducts.size > 0) bulkDelete.open(); };
  const handleBulkActivate  = () => runBulk("activate");
  const handleBulkDeactivate = () => runBulk("deactivate");

  return (
    <Layout>
      <div className="page-wrap">
        <div>
          <h1 className="page-title">Products &amp; Costs</h1>
          <p className="page-sub">What each page's products cost to enrich, per page.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Page Selector */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6 sticky top-8">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Pages</h2>

              {pagesLoading ? (
                <div className="text-gray-500">Loading...</div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1 lg:max-h-none lg:overflow-visible lg:pr-0">
                  {pages?.items?.map((page) => (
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
                        <input autoComplete="off"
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
                      <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">Price</th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">Stock</th>
                      <th className="px-6 py-3 text-center text-sm font-semibold text-gray-900 dark:text-white">Status</th>
                      <th className="px-6 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {productsLoading ? (
                      <tr>
                        <td colSpan="6" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                      </tr>
                    ) : productsIsError ? (
                      <tr>
                        <td colSpan="6" className="px-6 py-8 text-center text-red-500">{productsError?.message || "Failed to load products."}</td>
                      </tr>
                    ) : products?.data?.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="px-6 py-8 text-center text-gray-500">No products yet</td>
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
                            <input autoComplete="off"
                              type="checkbox"
                              checked={selectedProducts.has(product.id)}
                              onChange={() => toggleProductSelection(product.id)}
                              className="w-4 h-4 rounded border-gray-300 text-brand-600"
                            />
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{product.product_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400 text-right">{product.price != null ? `${product.price} BDT` : "—"}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400 text-right">{product.stock ?? "—"}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`text-xs px-2 py-1 rounded ${
                              product.normalization_status === "ok"
                                ? "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                            }`}>
                              {product.normalization_status === "ok" ? "✓" : "⏳"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <KebabMenu items={[{ label: "View", onClick: () => setViewProduct(product) }]} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                currentPage={offset / limit + 1}
                hasPrev={offset > 0}
                hasNext={!!products?.data && products.data.length >= limit}
                onPageChange={(p) => setOffset(Math.max(0, (p - 1) * limit))}
              />
            </div>
          </div>
        </div>
      </div>
      {viewProduct && (
        <ViewModal
          title={viewProduct.product_name}
          subtitle={`ID: ${viewProduct.id}`}
          onClose={() => setViewProduct(null)}
          fields={[
            { label: "Category", value: viewProduct.category },
            { label: "Price", value: viewProduct.price != null ? `${viewProduct.price} BDT` : null },
            { label: "Stock", value: viewProduct.stock },
            { label: "Selling", value: viewProduct.sale_status === "hold" ? "On hold (hidden from customers)" : "Continue" },
            { label: "Description", value: viewProduct.description && <span className="whitespace-pre-wrap">{viewProduct.description}</span> },
            { label: "AI cost (USD)", value: `$${Number(viewProduct.cost_usd || 0).toFixed(4)}` },
            { label: "AI cost (BDT)", value: `৳${Number(viewProduct.cost_bdt || 0).toFixed(0)}` },
            { label: "Status", value: viewProduct.normalization_status === "ok" ? "Processed" : "Processing" },
            { label: "Created", value: viewProduct.created_at ? new Date(viewProduct.created_at).toLocaleString() : null },
          ]}
        />
      )}

      <ConfirmModal
        {...bulkDelete.modalProps}
        title="Delete Products"
        confirmText={`Delete ${selectedProducts.size}`}
        message={`Delete ${selectedProducts.size} product(s)?`}
      />
    </Layout>
  );
}
