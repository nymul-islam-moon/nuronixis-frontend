import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPageUploadsList, submitProductUpload, deleteProductUpload } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function ProductUpload() {
  useAuthGuard("page");
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    product_name: "",
    post_link: "",
    category: "",
    description: "",
    price: "",
    discount_price: "",
    stock: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const { data: uploads, isLoading } = useQuery({
    queryKey: ["page-uploads"],
    queryFn: () => fetchPageUploadsList(0, 20)
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const cleanData = {
        product_name: formData.product_name.trim(),
        post_link: formData.post_link.trim(),
        category: formData.category.trim() || null,
        description: formData.description.trim() || null,
        price: formData.price ? parseFloat(formData.price) : null,
        discount_price: formData.discount_price ? parseFloat(formData.discount_price) : null,
        stock: formData.stock ? parseInt(formData.stock) : null
      };

      const response = await submitProductUpload(cleanData);

      if (response.ok) {
        setSuccessMsg("✅ Product submitted! Admin will review shortly.");
        setFormData({ product_name: "", post_link: "", category: "", description: "", price: "", discount_price: "", stock: "" });
        queryClient.invalidateQueries({ queryKey: ["page-uploads"] });
      } else {
        setErrorMsg(response.detail || "Failed to submit product");
      }
    } catch (err) {
      setErrorMsg(err.message || "Error submitting product");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (uploadId) => {
    if (!confirm("Delete this product submission?")) return;

    try {
      await deleteProductUpload(uploadId);
      queryClient.invalidateQueries({ queryKey: ["page-uploads"] });
      setSuccessMsg("✅ Product deleted");
    } catch (err) {
      setErrorMsg("Failed to delete");
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">📤 Submit Products</h1>

        {/* Submit Form */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">New Product</h2>

              {successMsg && <div className="mb-4 p-3 bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 rounded-lg text-sm">{successMsg}</div>}
              {errorMsg && <div className="mb-4 p-3 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 rounded-lg text-sm">{errorMsg}</div>}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Required: Product Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                    placeholder="e.g., Blue T-Shirt"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">1-255 characters</p>
                </div>

                {/* Required: Post Link */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Post Link <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.post_link}
                    onChange={(e) => setFormData({...formData, post_link: e.target.value})}
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional: Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category <span className="text-gray-500">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    placeholder="e.g., Clothing"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional: Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Description <span className="text-gray-500">(optional, can be short!)</span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Brief description. System will enrich with AI."
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional: Price */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Price (BDT) <span className="text-gray-500">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    placeholder="500"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional: Discount Price */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Discount Price (BDT) <span className="text-gray-500">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={formData.discount_price}
                    onChange={(e) => setFormData({...formData, discount_price: e.target.value})}
                    placeholder="400"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional: Stock */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Stock <span className="text-gray-500">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({...formData, stock: e.target.value})}
                    placeholder="15"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Product"}
                </button>
              </form>
            </div>
          </div>

          {/* Info Panel */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-500/10 p-6">
              <h3 className="text-lg font-bold text-blue-900 dark:text-blue-300 mb-4">✨ How It Works</h3>
              <ul className="space-y-3 text-sm text-blue-800 dark:text-blue-300">
                <li><strong>1. You submit:</strong> Minimal product data (name + link required)</li>
                <li><strong>2. We validate:</strong> Check required fields immediately</li>
                <li><strong>3. Admin reviews:</strong> Approve or ask for changes</li>
                <li><strong>4. AI enriches:</strong> Adds Bangla/English synonyms, use cases</li>
                <li><strong>5. Live:</strong> Product goes live, searchable by customers</li>
              </ul>
              <div className="mt-4 p-3 bg-white dark:bg-gray-900 rounded border border-blue-200 dark:border-blue-900">
                <p className="text-xs text-gray-700 dark:text-gray-400">💡 Sparse data is OK! You can submit just product name + link. AI will add the rest.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Submissions List */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">📋 Your Submissions</h2>

          {isLoading ? (
            <div className="text-gray-500">Loading...</div>
          ) : uploads?.data?.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No submissions yet</div>
          ) : (
            <div className="space-y-3">
              {uploads?.data?.map((upload) => (
                <div key={upload.id} className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 dark:bg-white/[0.02]">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-gray-900 dark:text-white">{upload.product_name}</h3>
                        <span className={`text-xs px-2 py-1 rounded ${
                          upload.is_valid
                            ? "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400"
                            : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
                        }`}>
                          {upload.is_valid ? "✅ Valid" : "❌ Has errors"}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          upload.approval_status === "pending"
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                            : upload.approval_status === "approved"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                            : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
                        }`}>
                          {upload.approval_status === "pending" ? "⏳ Pending" : upload.approval_status === "approved" ? "✓ Approved" : "✗ Rejected"}
                        </span>
                      </div>

                      {upload.validation_errors?.length > 0 && (
                        <div className="mb-2 p-2 bg-red-50 dark:bg-red-500/10 rounded">
                          <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Validation Issues:</p>
                          <ul className="text-xs text-red-600 dark:text-red-300 space-y-1">
                            {upload.validation_errors.map((err, i) => (
                              <li key={i}>• <strong>{err.field}:</strong> {err.error}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {upload.admin_notes && (
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          <strong>Admin note:</strong> {upload.admin_notes}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDelete(upload.id)}
                      disabled={upload.approval_status === "approved"}
                      className="text-xs px-3 py-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
