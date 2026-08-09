import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPageProducts } from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";

export default function PageProducts() {
  const navigate = useNavigate();
  usePageOwnerAuth();

  const productsQ = useQuery({
    queryKey: ["page-products"],
    queryFn: () => fetchPageProducts(0, 1000)
  });

  const products = productsQ.data?.data?.items ?? [];

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Header with Upload Button */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Live Products</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Successfully enriched & embedded products ({products.length})
            </p>
          </div>
          <button
            onClick={() => navigate("/page/upload")}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
          >
            📤 Upload Product
          </button>
        </div>

        {/* Products List */}
        {productsQ.error ? (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-sm">
            Error: {productsQ.error.message}
          </div>
        ) : productsQ.isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No live products yet. Click the Upload button above to get started!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-4 space-y-2 hover:border-blue-300 dark:hover:border-blue-600 transition"
              >
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                  {product.product_name}
                </h3>

                {product.category && (
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    📁 {product.category}
                  </p>
                )}

                <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-800">
                  {product.price && (
                    <span className="font-medium text-gray-900 dark:text-white text-sm">
                      ৳{parseFloat(product.price).toFixed(0)}
                    </span>
                  )}
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                    ✓ Live
                  </span>
                </div>

                {product.stock !== undefined && (
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    📦 {product.stock} in stock
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
