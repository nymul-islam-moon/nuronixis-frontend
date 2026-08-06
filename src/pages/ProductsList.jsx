import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPageProducts } from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";

export default function ProductsList() {
  usePageOwnerAuth();
  const queryClient = useQueryClient();

  const [offset, setOffset] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const limit = 20;

  const { data: products, isLoading } = useQuery({
    queryKey: ["page-products", offset],
    queryFn: () => fetchPageProducts(offset, limit)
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
    if (selectedProducts.size === products?.data?.length && products?.data?.length > 0) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(products?.data?.map(p => p.id) || []));
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">📦 Your Products</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">Products that are live and searchable by customers</p>

        {isLoading ? (
          <div className="text-gray-500">Loading...</div>
        ) : products?.data?.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No products yet</p>
            <a href="/page/uploads" className="text-brand-500 hover:underline">Submit your first product →</a>
          </div>
        ) : (
          <>
            {/* Bulk Actions */}
            {selectedProducts.size > 0 && (
              <div className="mb-6 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  {selectedProducts.size} product{selectedProducts.size !== 1 ? 's' : ''} selected
                </p>
                <div className="flex gap-2">
                  <button
                    className="px-4 py-2 bg-amber-600 text-white text-sm font-medium rounded-lg hover:bg-amber-700 transition"
                  >
                    ⏸️ Archive Selected
                  </button>
                </div>
              </div>
            )}

            {actionMsg.text && (
              <div
                className={`mb-6 p-4 rounded-lg text-sm ${
                  actionMsg.type === "success"
                    ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                }`}
              >
                {actionMsg.text}
              </div>
            )}

            {/* Select All */}
            {products?.data?.length > 0 && (
              <div className="mb-4 flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <input
                  type="checkbox"
                  checked={
                    selectedProducts.size > 0 &&
                    products?.data?.every(p => selectedProducts.has(p.id))
                  }
                  onChange={selectAllOnPage}
                  className="w-4 h-4 rounded border-gray-300 text-brand-600"
                />
                <span className="text-sm text-gray-700 dark:text-gray-400">
                  Select all products on this page
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products?.data?.map((product) => (
                <div
                  key={product.id}
                  className={`rounded-lg border overflow-hidden hover:shadow-lg dark:hover:shadow-lg/20 transition ${
                    selectedProducts.has(product.id)
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                      : "border-gray-200 dark:border-gray-800"
                  }`}
                >
                  {/* Checkbox */}
                  <div className="p-3 border-b border-gray-200 dark:border-gray-800 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedProducts.has(product.id)}
                      onChange={() => toggleProductSelection(product.id)}
                      className="w-4 h-4 rounded border-gray-300 text-brand-600"
                    />
                    <span className="text-xs text-gray-500 dark:text-gray-400">Select</span>
                  </div>

                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 dark:text-white mb-2">{product.product_name}</h3>
                    {product.category && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{product.category}</p>
                    )}

                    {product.description && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 mb-3 line-clamp-2">{product.description}</p>
                    )}

                    <div className="flex items-center justify-between text-sm">
                      {product.price && (
                        <span className="font-medium text-gray-900 dark:text-white">{product.price} BDT</span>
                      )}
                      {product.stock !== undefined && (
                        <span className="text-gray-600 dark:text-gray-400">Stock: {product.stock}</span>
                      )}
                    </div>

                    {product.normalization_status && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                        <span className={`text-xs px-2 py-1 rounded ${
                          product.normalization_status === "ok"
                            ? "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                        }`}>
                          {product.normalization_status === "ok" ? "✓ Enriched" : "⏳ Processing"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex justify-center gap-2 mt-8">
              <button
                onClick={() => setOffset(Math.max(0, offset - limit))}
                disabled={offset === 0}
                className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg disabled:opacity-50"
              >
                ← Previous
              </button>
              <span className="px-4 py-2 text-gray-600 dark:text-gray-400">
                {offset / limit + 1}
              </span>
              <button
                onClick={() => setOffset(offset + limit)}
                disabled={!products?.data || products.data.length < limit}
                className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg disabled:opacity-50"
              >
                Next →
              </button>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
