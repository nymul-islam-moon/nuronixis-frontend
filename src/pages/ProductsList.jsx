import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPageProducts } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function ProductsList() {
  useAuthGuard("page");
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const { data: products, isLoading } = useQuery({
    queryKey: ["page-products", offset],
    queryFn: () => fetchPageProducts(offset, limit)
  });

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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products?.data?.map((product) => (
                <div key={product.id} className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden hover:shadow-lg dark:hover:shadow-lg/20 transition">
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
