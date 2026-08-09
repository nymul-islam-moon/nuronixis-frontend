import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  fetchPageUploadsList,
  submitProductUpload,
  updateProductUpload,
  deleteProductUpload,
  submitProductForReview,
  fetchPageProducts,
  uploadProductsCSV,
  bulkSubmitProductsForReview,
} from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";
import { getProductValidationSummary } from "../utils/tokenCalculator";
import Layout from "../components/Layout";

function StatusBadge({ status }) {
  const statusColors = {
    draft: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
    submitted_for_review: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400",
    under_review: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    approved: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400",
    rejected: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
    enriching: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400",
    live: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
  };
  const colors = statusColors[status] || statusColors.draft;
  const statusLabels = {
    draft: "📝 Draft",
    submitted_for_review: "📤 Submitted",
    under_review: "👀 Reviewing",
    approved: "✅ Approved",
    rejected: "❌ Rejected",
    enriching: "⚡ Enriching",
    live: "🎉 Live"
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors}`}>
      {statusLabels[status] || status}
    </span>
  );
}

export default function ProductManagement() {
  const queryClient = useQueryClient();

  // Validate page owner is authenticated and page still exists
  usePageOwnerAuth();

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
  const [activeTab, setActiveTab] = useState("upload");
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvMsg, setCsvMsg] = useState({ type: "", text: "" });
  const [uploadPage, setUploadPage] = useState(0);
  const [selectedUploads, setSelectedUploads] = useState(new Set());
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [validation, setValidation] = useState({ is_valid: true, errors: [], tokenData: null });
  const [sendingAllProgress, setSendingAllProgress] = useState({ isProcessing: false, current: 0, total: 0 });

  const uploadsPerPage = 10;
  const uploadsQ = useQuery({
    queryKey: ["page-uploads"],
    queryFn: () => fetchPageUploadsList(0, 1000)
  });

  const productsQ = useQuery({
    queryKey: ["page-products"],
    queryFn: () => fetchPageProducts(0, 100)
  });

  const uploads = uploadsQ.data?.data ?? [];
  const products = productsQ.data?.data ?? [];
  const totalPages = Math.ceil(uploads.length / uploadsPerPage);
  const paginatedUploads = uploads.slice(uploadPage * uploadsPerPage, (uploadPage + 1) * uploadsPerPage);

  // Validate form on any change
  const handleFormChange = (field, value) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    // Real-time validation
    const validationResult = getProductValidationSummary(newFormData);
    setValidation(validationResult);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg({ type: "", text: "" });

    // Final validation check
    const validationResult = getProductValidationSummary(formData);
    if (!validationResult.is_valid) {
      setFormMsg({
        type: "error",
        text: "❌ Fix validation errors above before submitting"
      });
      setSubmitting(false);
      return;
    }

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
        await updateProductUpload(editingId, cleanData);
        setFormMsg({ type: "success", text: "✅ Product updated" });
        setEditingId(null);
      } else {
        await submitProductUpload(cleanData);
        setFormMsg({ type: "success", text: "✅ Product saved as draft" });
      }

      setFormData({
        product_name: "",
        post_link: "",
        category: "",
        description: "",
        price: "",
        discount_price: "",
        stock: ""
      });
      setValidation({ is_valid: true, errors: [], tokenData: null });

      await uploadsQ.refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: err.message || "Error saving product" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (uploadId) => {
    if (!confirm("Delete this product?")) return;
    try {
      await deleteProductUpload(uploadId);
      setFormMsg({ type: "success", text: "✅ Deleted" });
      await uploadsQ.refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: err.message });
    }
  };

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
  };

  const handleSubmitForReview = async (uploadId) => {
    try {
      await submitProductForReview(uploadId);
      setFormMsg({ type: "success", text: "✅ Submitted for review" });
      await uploadsQ.refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: err.message });
    }
  };

  const handleBulkSubmit = async () => {
    if (selectedUploads.size === 0) {
      setFormMsg({ type: "error", text: "Select at least one product" });
      return;
    }
    setBulkSubmitting(true);
    setFormMsg({ type: "", text: "" });
    try {
      await bulkSubmitProductsForReview(Array.from(selectedUploads));
      setFormMsg({ type: "success", text: `✅ Submitted ${selectedUploads.size} products for review` });
      setSelectedUploads(new Set());
      await uploadsQ.refetch();
    } catch (err) {
      setFormMsg({ type: "error", text: err.message });
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleSendAllValidProducts = async () => {
    const validProducts = uploads.filter(u => u.is_valid);

    if (validProducts.length === 0) {
      setFormMsg({
        type: "error",
        text: "❌ No valid products to send. Please fix validation errors first."
      });
      return;
    }

    const invalidCount = uploads.length - validProducts.length;
    if (invalidCount > 0) {
      setFormMsg({
        type: "warning",
        text: `⚠️ Found ${invalidCount} invalid product(s). Sending only ${validProducts.length} valid product(s)...`
      });
    }

    setSendingAllProgress({ isProcessing: true, current: 0, total: validProducts.length });
    setFormMsg({ type: "", text: "" });

    let successCount = 0;
    let failedCount = 0;
    const failedProducts = [];

    for (let i = 0; i < validProducts.length; i++) {
      const product = validProducts[i];
      setSendingAllProgress({ isProcessing: true, current: i + 1, total: validProducts.length });

      try {
        await submitProductForReview(product.id);
        successCount++;
      } catch (err) {
        failedCount++;
        failedProducts.push({ name: product.product_name, error: err.message });
        console.error(`Failed to send ${product.product_name}:`, err);
      }

      // Small delay to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    setSendingAllProgress({ isProcessing: false, current: 0, total: 0 });
    await uploadsQ.refetch();

    if (failedCount === 0) {
      setFormMsg({
        type: "success",
        text: `✅ Successfully sent all ${successCount} product(s) for admin approval!`
      });
    } else {
      setFormMsg({
        type: "warning",
        text: `⚠️ Sent ${successCount}/${validProducts.length} products. ${failedCount} failed.`
      });
    }
  };

  const toggleUploadSelection = (uploadId) => {
    const newSet = new Set(selectedUploads);
    if (newSet.has(uploadId)) {
      newSet.delete(uploadId);
    } else {
      newSet.add(uploadId);
    }
    setSelectedUploads(newSet);
  };

  const selectAllOnPage = () => {
    const selectableIds = paginatedUploads
      .filter(u => u.submission_status === "draft" || u.submission_status === "rejected")
      .map(u => u.id);

    if (selectedUploads.size === selectableIds.length && selectableIds.length > 0) {
      setSelectedUploads(new Set());
    } else {
      setSelectedUploads(new Set(selectableIds));
    }
  };

  const handleCSVUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      setCsvMsg({ type: "error", text: "❌ Please select a CSV file" });
      return;
    }

    setCsvUploading(true);
    setCsvMsg({ type: "", text: "" });

    try {
      const result = await uploadProductsCSV(file);
      setCsvMsg({
        type: "success",
        text: `✅ ${result.data.created} products created. ${result.data.errors.length > 0 ? result.data.errors.length + ' errors.' : 'All uploaded successfully!'}`
      });
      e.target.value = '';
      await uploadsQ.refetch();
    } catch (err) {
      setCsvMsg({ type: "error", text: err.message });
    } finally {
      setCsvUploading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Product Management</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Upload and manage your products.
          </p>
        </div>

        <div className="flex gap-2 border-b border-gray-200 dark:border-gray-800">
          <button
            onClick={() => setActiveTab("upload")}
            className={`px-4 py-2 font-medium border-b-2 transition ${
              activeTab === "upload"
                ? "border-brand-500 text-brand-600 dark:text-brand-400"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300"
            }`}
          >
            📤 Upload Products
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 font-medium border-b-2 transition ${
              activeTab === "products"
                ? "border-brand-500 text-brand-600 dark:text-brand-400"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300"
            }`}
          >
            🎉 Live Products
          </button>
        </div>

        {activeTab === "upload" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">📝 New Product</h2>

              {formMsg.text && (
                <div
                  className={`p-3 rounded-lg text-sm mb-4 ${
                    formMsg.type === "success"
                      ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                      : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                  }`}
                >
                  {formMsg.text}
                </div>
              )}


              {/* Validation Errors */}
              {validation.errors.length > 0 && (
                <div className="p-3 rounded-lg text-sm mb-4 bg-red-50 dark:bg-red-500/10 space-y-1">
                  {validation.errors.map((err, i) => (
                    <div key={i} className="text-red-700 dark:text-red-400">
                      {err.error}
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitForm} className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => handleFormChange("product_name", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    placeholder="Enter product name (max 200 chars)"
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {formData.product_name.length}/200 characters
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Post Link <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.post_link}
                    onChange={(e) => handleFormChange("post_link", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => handleFormChange("category", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    placeholder="e.g. Electronics, Clothing (max 100 chars)"
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {formData.category.length}/100 characters
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleFormChange("description", e.target.value)}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm resize-none"
                    placeholder="Describe your product (max 2500 chars for LLM efficiency)"
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {formData.description.length}/2500 characters
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Price (BDT)</label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => handleFormChange("price", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                      placeholder="0-100,000,000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Discount (BDT)</label>
                    <input
                      type="number"
                      value={formData.discount_price}
                      onChange={(e) => handleFormChange("discount_price", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                      placeholder="Less than price"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock</label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => handleFormChange("stock", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    placeholder="0-1,000,000"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !validation.is_valid}
                  className={`w-full px-4 py-2 text-white rounded-lg font-medium transition ${
                    !validation.is_valid
                      ? "bg-gray-400 cursor-not-allowed opacity-50"
                      : "bg-brand-500 hover:bg-brand-600"
                  }`}
                >
                  {submitting ? "Saving..." : editingId ? "📝 Update" : "➕ Create Draft"}
                </button>
              </form>

              {/* CSV Bulk Upload */}
              <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3">📦 Bulk Upload (CSV)</h3>

                {csvMsg.text && (
                  <div
                    className={`p-2.5 rounded-lg text-sm mb-3 ${
                      csvMsg.type === "success"
                        ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                        : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                    }`}
                  >
                    {csvMsg.text}
                  </div>
                )}

                <label className="block">
                  <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-4 text-center cursor-pointer hover:border-brand-400 dark:hover:border-brand-500 transition">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleCSVUpload}
                      disabled={csvUploading}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <div className="pointer-events-none">
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {csvUploading ? "Uploading..." : "Click to select CSV file"}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        Columns: product_name, post_link, category, description, price, discount_price, stock
                      </p>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">📋 Submissions</h2>
                <div className="flex items-center gap-2">
                  {uploads.filter(u => u.is_valid).length > 0 && (
                    <span className="text-xs font-medium text-green-600 dark:text-green-400">
                      {uploads.filter(u => u.is_valid).length}/{uploads.length} valid
                    </span>
                  )}
                  {selectedUploads.size > 0 && (
                    <span className="text-xs font-medium text-brand-600 dark:text-brand-400">
                      {selectedUploads.size} selected
                    </span>
                  )}
                </div>
              </div>

              {/* Send All Valid Products Section */}
              {uploads.length > 0 && (
                <div className="mb-4 p-3 bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 rounded-lg space-y-3">
                  <p className="text-sm font-medium text-purple-900 dark:text-purple-100">
                    📤 Send All Valid Products ({uploads.filter(u => u.is_valid).length}/{uploads.length})
                  </p>

                  {/* Progress Bar */}
                  {sendingAllProgress.isProcessing && (
                    <div className="space-y-2">
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-purple-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${(sendingAllProgress.current / sendingAllProgress.total) * 100}%`
                          }}
                        />
                      </div>
                      <p className="text-xs text-purple-700 dark:text-purple-300">
                        Processing: {sendingAllProgress.current}/{sendingAllProgress.total} products...
                      </p>
                    </div>
                  )}

                  <button
                    onClick={handleSendAllValidProducts}
                    disabled={sendingAllProgress.isProcessing || uploads.filter(u => u.is_valid).length === 0}
                    className="w-full px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 transition"
                  >
                    {sendingAllProgress.isProcessing
                      ? `Sending... ${sendingAllProgress.current}/${sendingAllProgress.total}`
                      : `📤 Send All ${uploads.filter(u => u.is_valid).length} Valid Products for Review`}
                  </button>
                  <p className="text-xs text-purple-700 dark:text-purple-300">
                    ℹ️ Sends only valid products. Invalid ones need to be fixed first.
                  </p>
                </div>
              )}

              {/* Bulk Submit Section (for selected products) */}
              {selectedUploads.size > 0 && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg space-y-3">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    {selectedUploads.size} product{selectedUploads.size !== 1 ? 's' : ''} selected for submit
                  </p>
                  <button
                    onClick={handleBulkSubmit}
                    disabled={bulkSubmitting}
                    className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                  >
                    {bulkSubmitting ? "Submitting..." : `📤 Submit Selected ${selectedUploads.size} for Review`}
                  </button>
                </div>
              )}

              {uploadsQ.error ? (
                <div className="text-center py-8 text-red-600 dark:text-red-400">Error: {uploadsQ.error.message}</div>
              ) : uploadsQ.isLoading ? (
                <div className="text-gray-500">Loading...</div>
              ) : uploads.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No submissions yet</div>
              ) : (
                <>
                  {/* Select All Checkbox */}
                  {paginatedUploads.some(u => u.submission_status === "draft" || u.submission_status === "rejected") && (
                    <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg mb-4">
                      <input
                        type="checkbox"
                        checked={
                          selectedUploads.size > 0 &&
                          paginatedUploads
                            .filter(u => u.submission_status === "draft" || u.submission_status === "rejected")
                            .every(u => selectedUploads.has(u.id))
                        }
                        onChange={selectAllOnPage}
                        className="w-4 h-4 rounded border-gray-300 text-brand-600"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-400">
                        Select all editable products on this page
                      </span>
                    </div>
                  )}

                  <div className="space-y-2 mb-4">
                    {paginatedUploads.map((upload) => (
                      <div key={upload.id} className={`p-4 border rounded-lg transition ${
                        selectedUploads.has(upload.id)
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                          : upload.is_valid
                          ? "border-green-200 dark:border-green-800 bg-green-50/30 dark:bg-green-500/10"
                          : "border-red-200 dark:border-red-800 bg-red-50/30 dark:bg-red-500/10"
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-start gap-3 flex-1">
                            {(upload.submission_status === "draft" || upload.submission_status === "rejected") && (
                              <input
                                type="checkbox"
                                checked={selectedUploads.has(upload.id)}
                                onChange={() => toggleUploadSelection(upload.id)}
                                className="mt-1 w-4 h-4 rounded border-gray-300 text-brand-600"
                              />
                            )}
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-gray-900 dark:text-white">{upload.product_name}</p>
                                {upload.is_valid ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400">
                                    ✅ Valid
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400">
                                    ❌ Invalid
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {upload.category && `${upload.category} • `}
                                {upload.post_link}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={upload.submission_status || "draft"} />
                        </div>

                        <div className="flex gap-2 mt-3">
                          {(upload.submission_status === "draft" || upload.submission_status === "rejected") && (
                            <>
                              <button
                                onClick={() => handleEdit(upload)}
                                className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 dark:hover:bg-blue-500/20"
                              >
                                ✏️ Edit
                              </button>
                              <button
                                onClick={() => handleDelete(upload.id)}
                                className="text-xs px-2 py-1 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded hover:bg-red-100 dark:hover:bg-red-500/20"
                              >
                                🗑️ Delete
                              </button>
                              {upload.is_valid && (
                                <button
                                  onClick={() => handleSubmitForReview(upload.id)}
                                  className="text-xs px-2 py-1 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 rounded hover:bg-green-100 dark:hover:bg-green-500/20"
                                >
                                  📤 Submit
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        {upload.rejection_reason && (
                          <div className="mt-3 p-2 bg-red-50 dark:bg-red-500/10 rounded text-xs text-red-700 dark:text-red-400">
                            <strong>Feedback:</strong> {upload.rejection_reason}
                          </div>
                        )}

                        {!upload.is_valid && upload.validation_errors && (
                          <div className="mt-3 space-y-1">
                            {upload.validation_errors.map((err, i) => (
                              <div key={i} className="text-xs text-red-600 dark:text-red-400">
                                • <strong>{err.field}:</strong> {err.error}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
                      <button
                        onClick={() => setUploadPage(Math.max(0, uploadPage - 1))}
                        disabled={uploadPage === 0}
                        className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 disabled:opacity-50"
                      >
                        ← Previous
                      </button>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Page {uploadPage + 1} of {totalPages}
                      </span>
                      <button
                        onClick={() => setUploadPage(Math.min(totalPages - 1, uploadPage + 1))}
                        disabled={uploadPage === totalPages - 1}
                        className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 disabled:opacity-50"
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === "products" && (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">📦 Published Products</h2>

            {productsQ.error ? (
              <div className="text-center py-8 text-red-600 dark:text-red-400">Error: {productsQ.error.message}</div>
            ) : productsQ.isLoading ? (
              <div className="text-gray-500">Loading...</div>
            ) : products.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No live products yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 font-semibold text-gray-900 dark:text-white">Product Name</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-900 dark:text-white">Category</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-900 dark:text-white">Price</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-900 dark:text-white">Stock</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-900 dark:text-white">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                        <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">{product.product_name}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{product.category || "—"}</td>
                        <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">
                          {product.price ? `৳${parseFloat(product.price).toFixed(0)}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{product.stock ?? "—"}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                            ✓ Live & Searchable
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
