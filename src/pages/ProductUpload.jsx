import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import {
  submitProductUpload,
  updateProductUpload,
  deleteProductUpload,
  submitProductForReview,
  getPageUploadDetails,
  fetchPageUploadsList,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function ProductUpload() {
  useAuthGuard("page");
  const queryClient = useQueryClient();

  // Form state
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
  const [formMsg, setFormMsg] = useState({ type: "", text: "" });
  const [editingId, setEditingId] = useState(null);

  // List all uploads
  const { data: uploadsData, isLoading, refetch } = useQuery({
    queryKey: ["page-uploads"],
    queryFn: () => fetchPageUploadsList(0, 100)
  });

  const uploads = uploadsData?.data ?? [];

  // Handle create/update product
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg({ type: "", text: "" });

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

      if (editingId) {
        // Update existing draft/rejected product
        await updateProductUpload(editingId, cleanData);
        setFormMsg({ type: "success", text: "✅ Product updated. Fix validation errors or submit for review." });
        setEditingId(null);
      } else {
        // Create new draft
        await submitProductUpload(cleanData);
        setFormMsg({ type: "success", text: "✅ Product saved as draft." });
      }

      // Reset form
      setFormData({
        product_name: "",
        post_link: "",
        category: "",
        description: "",
        price: "",
        discount_price: "",
        stock: ""
      });

      refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: err.message || "Error saving product" });
    } finally {
      setSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async (uploadId) => {
    if (!confirm("Delete this product submission?")) return;

    try {
      await deleteProductUpload(uploadId);
      setFormMsg({ type: "success", text: "✅ Product deleted" });
      refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: "Failed to delete: " + err.message });
    }
  };

  // Handle edit
  const handleEdit = (upload) => {
    setEditingId(upload.id);
    setFormData({
      product_name: upload.product_name || "",
      post_link: upload.post_link || "",
      category: upload.category || "",
      description: upload.description || "",
      price: upload.price || "",
      discount_price: upload.discount_price || "",
      stock: upload.stock || ""
    });
    setFormMsg({ type: "", text: "" });
    window.scrollTo(0, 0);
  };

  // Handle submit for review
  const handleSubmitForReview = async (uploadId) => {
    try {
      await submitProductForReview(uploadId);
      setFormMsg({ type: "success", text: "✅ Submitted for admin review" });
      refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: err.message || "Failed to submit" });
    }
  };

  // Get status badge
  const getStatusBadge = (upload) => {
    const statusColors = {
      draft: { bg: "bg-gray-100 dark:bg-gray-800", text: "text-gray-700 dark:text-gray-300" },
      submitted_for_review: { bg: "bg-blue-100 dark:bg-blue-500/20", text: "text-blue-700 dark:text-blue-400" },
      under_review: { bg: "bg-amber-100 dark:bg-amber-500/20", text: "text-amber-700 dark:text-amber-400" },
      approved: { bg: "bg-green-100 dark:bg-green-500/20", text: "text-green-700 dark:text-green-400" },
      rejected: { bg: "bg-red-100 dark:bg-red-500/20", text: "text-red-700 dark:text-red-400" },
      enriching: { bg: "bg-purple-100 dark:bg-purple-500/20", text: "text-purple-700 dark:text-purple-400" },
      live: { bg: "bg-emerald-100 dark:bg-emerald-500/20", text: "text-emerald-700 dark:text-emerald-400" }
    };

    const status = upload.submission_status || "draft";
    const colors = statusColors[status] || statusColors.draft;

    const statusLabels = {
      draft: "📝 Draft",
      submitted_for_review: "📤 Submitted",
      under_review: "👀 Admin Reviewing",
      approved: "✅ Approved",
      rejected: "❌ Rejected",
      enriching: "⚡ Enriching",
      live: "🎉 Live"
    };

    return (
      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${colors.bg} ${colors.text}`}>
        {statusLabels[status]}
      </span>
    );
  };

  const validationOk = (upload) => upload.is_valid;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">📤 Submit Products for Review</h1>

        {/* Form Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Product Form */}
          <div>
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                {editingId ? "✏️ Edit Product" : "➕ New Product"}
              </h2>

              {formMsg.text && (
                <div className={`mb-4 p-3 rounded-lg text-sm ${
                  formMsg.type === "success"
                    ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                }`}>
                  {formMsg.text}
                </div>
              )}

              <form onSubmit={handleSubmitForm} className="space-y-4">
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                    placeholder="e.g., Green Tea Premium"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Post Link */}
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

                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category <span className="text-gray-500">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    placeholder="e.g., Tea"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Description <span className="text-gray-500">(optional)</span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Brief description..."
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Price */}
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

                {/* Discount Price */}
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

                {/* Stock */}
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

                {/* Buttons */}
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50 font-medium"
                  >
                    {submitting ? "Saving..." : editingId ? "Update Product" : "Save as Draft"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setFormData({
                          product_name: "",
                          post_link: "",
                          category: "",
                          description: "",
                          price: "",
                          discount_price: "",
                          stock: ""
                        });
                      }}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Info Panel */}
          <div>
            <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-500/10 p-6">
              <h3 className="text-lg font-bold text-blue-900 dark:text-blue-300 mb-4">📋 Workflow</h3>
              <ol className="space-y-3 text-sm text-blue-800 dark:text-blue-300">
                <li><strong>1. Create</strong> - Save product as draft</li>
                <li><strong>2. Validate</strong> - System checks required fields</li>
                <li><strong>3. Edit</strong> - Fix any validation errors</li>
                <li><strong>4. Submit</strong> - Send for admin review</li>
                <li><strong>5. Review</strong> - Admin checks and approves/rejects</li>
                <li><strong>6. Enrich</strong> - AI adds synonyms, keywords, embeddings</li>
                <li><strong>7. Live</strong> - Product is now searchable!</li>
              </ol>
              <div className="mt-4 p-3 bg-white dark:bg-gray-900 rounded border border-blue-200 dark:border-blue-900 text-xs text-gray-700 dark:text-gray-400">
                💡 <strong>Tip:</strong> Name + Link are required. Everything else can be added during enrichment.
              </div>
            </div>
          </div>
        </div>

        {/* Submissions List */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">📋 Your Submissions</h2>

          {isLoading ? (
            <div className="text-center py-12 text-gray-500">Loading...</div>
          ) : uploads.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No submissions yet. Create your first product!</div>
          ) : (
            <div className="space-y-3">
              {uploads.map((upload) => (
                <div
                  key={upload.id}
                  className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 dark:bg-white/[0.02]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-gray-900 dark:text-white">{upload.product_name}</h3>
                        {getStatusBadge(upload)}
                      </div>

                      {/* Validation Errors */}
                      {!upload.is_valid && upload.validation_errors?.length > 0 && (
                        <div className="mb-3 p-2 bg-red-50 dark:bg-red-500/10 rounded">
                          <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">❌ Validation Issues:</p>
                          <ul className="text-xs text-red-600 dark:text-red-300 space-y-1">
                            {upload.validation_errors.map((err, i) => (
                              <li key={i}>• <strong>{err.field}:</strong> {err.error}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Admin Rejection Reason */}
                      {upload.rejection_reason && (
                        <div className="mb-3 p-2 bg-amber-50 dark:bg-amber-500/10 rounded">
                          <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">⚠️ Admin Feedback:</p>
                          <p className="text-xs text-amber-600 dark:text-amber-300">{upload.rejection_reason}</p>
                        </div>
                      )}

                      {/* Admin Notes */}
                      {upload.admin_notes && (
                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Admin notes:</strong> {upload.admin_notes}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      {upload.submission_status === "draft" && (
                        <>
                          <button
                            onClick={() => handleEdit(upload)}
                            className="text-xs px-3 py-1 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-200 dark:hover:bg-blue-500/30"
                          >
                            Edit
                          </button>
                          {upload.is_valid && (
                            <button
                              onClick={() => handleSubmitForReview(upload.id)}
                              className="text-xs px-3 py-1 bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded hover:bg-brand-200 dark:hover:bg-brand-500/30"
                            >
                              Submit
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(upload.id)}
                            className="text-xs px-3 py-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded"
                          >
                            Delete
                          </button>
                        </>
                      )}

                      {upload.submission_status === "rejected" && (
                        <>
                          <button
                            onClick={() => handleEdit(upload)}
                            className="text-xs px-3 py-1 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-200 dark:hover:bg-blue-500/30"
                          >
                            Edit
                          </button>
                          {upload.is_valid && (
                            <button
                              onClick={() => handleSubmitForReview(upload.id)}
                              className="text-xs px-3 py-1 bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded hover:bg-brand-200 dark:hover:bg-brand-500/30"
                            >
                              Resubmit
                            </button>
                          )}
                        </>
                      )}
                    </div>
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
