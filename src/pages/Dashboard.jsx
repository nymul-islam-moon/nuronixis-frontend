import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  fetchPages,
  fetchPageUploadsList,
  submitProductUpload,
  updateProductUpload,
  deleteProductUpload,
  submitProductForReview,
  fetchPageProducts,
  uploadProductsCSV,
  checkMetaConnection,
  bulkSubmitProductsForReview,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";
import Layout from "../components/Layout";

const isAdmin = () => !!localStorage.getItem("admin_token");
const isPageOwner = () => !!localStorage.getItem("page_token");

function SectionCard({ title, iconBg, icon, metrics, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className={`flex items-center justify-center w-11 h-11 rounded-xl flex-shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-white/80">{title}</h3>
      </div>
      <div className="border-t border-gray-100 dark:border-gray-800 mb-4" />
      <div className="flex items-stretch divide-x divide-gray-100 dark:divide-gray-800">
        {metrics.map((m) => (
          <div key={m.label} className="flex-1 px-3 first:pl-0 last:pr-0 text-center">
            <p className="text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading
                ? <span className="inline-block w-8 h-6 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
                : m.value ?? 0}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-tight">{m.label}</p>
            {m.dot && (
              <span className={`mt-1.5 inline-block w-1.5 h-1.5 rounded-full ${m.dot}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inactive
    </span>
  );
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function SkeletonRows({ cols, rows = 4 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i}>
      {Array.from({ length: cols }).map((__, j) => (
        <td key={j} className="px-5 py-3">
          <div className="h-4 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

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

export default function Dashboard() {
  const userRole = isAdmin() ? "admin" : isPageOwner() ? "page" : null;
  const queryClient = useQueryClient();

  // Admin view
  if (userRole === "admin") {
    const pagesQ = useQuery({
      queryKey: ["pages"],
      queryFn: fetchPages
    });

    useAuthGuard(pagesQ.error);
    const allPages = pagesQ.data?.items ?? [];
    const pages = allPages.slice(0, 6);

    const stats = {
      pagesTotal: allPages.length,
      pagesActive: allPages.filter((p) => p.is_active).length,
      pagesInactive: allPages.filter((p) => !p.is_active).length,
    };

    return (
      <Layout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Overview of pages and submissions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SectionCard
              loading={pagesQ.isLoading}
              title="Pages"
              iconBg="bg-emerald-50 dark:bg-emerald-500/15"
              icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M8.50391 4.25C8.50391 3.83579 8.83969 3.5 9.25391 3.5H15.2777C15.4766 3.5 15.6674 3.57902 15.8081 3.71967L18.2807 6.19234C18.4214 6.333 18.5004 6.52376 18.5004 6.72268V16.75C18.5004 17.1642 18.1646 17.5 17.7504 17.5H16.248V17.4993H14.748V17.5H9.25391C8.83969 17.5 8.50391 17.1642 8.50391 16.75V4.25ZM14.748 19H9.25391C8.01126 19 7.00391 17.9926 7.00391 16.75V6.49854H6.24805C5.83383 6.49854 5.49805 6.83432 5.49805 7.24854V19.75C5.49805 20.1642 5.83383 20.5 6.24805 20.5H13.998C14.4123 20.5 14.748 20.1642 14.748 19.75L14.748 19ZM7.00391 4.99854V4.25C7.00391 3.00736 8.01127 2 9.25391 2H15.2777C15.8745 2 16.4468 2.23705 16.8687 2.659L19.3414 5.13168C19.7634 5.55364 20.0004 6.12594 20.0004 6.72268V16.75C20.0004 17.9926 18.9931 19 17.7504 19H16.248L16.248 19.75C16.248 20.9926 15.2407 22 13.998 22H6.24805C5.00541 22 3.99805 20.9926 3.99805 19.75V7.24854C3.99805 6.00589 5.00541 4.99854 6.24805 4.99854H7.00391Z"/></svg>}
              metrics={[
                { label: "Total", value: stats?.pagesTotal, dot: "bg-emerald-400" },
                { label: "Active", value: stats?.pagesActive, dot: "bg-teal-400" },
                { label: "Inactive", value: stats?.pagesInactive, dot: "bg-rose-400" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Recent Pages</h3>
                <span className="text-xs text-gray-400 dark:text-gray-500">Last 6</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-900/50 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <tr>
                      <th className="px-5 py-3 text-left font-medium">Page</th>
                      <th className="px-5 py-3 text-left font-medium">Username</th>
                      <th className="px-5 py-3 text-left font-medium">Active</th>
                      <th className="px-5 py-3 text-left font-medium">LLM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {pagesQ.isLoading
                      ? <SkeletonRows cols={4} />
                      : pages.length === 0
                        ? (
                          <tr>
                            <td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400 dark:text-gray-500">
                              No pages yet.
                            </td>
                          </tr>
                        )
                        : pages.map((p) => (
                          <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                            <td className="px-5 py-3 font-medium text-gray-800 dark:text-white/90 truncate max-w-[130px]">{p.page_name}</td>
                            <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{p.page_username}</td>
                            <td className="px-5 py-3"><Badge active={p.is_active} /></td>
                            <td className="px-5 py-3">
                              {p.llm_enabled
                                ? <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">On</span>
                                : <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">Off</span>
                              }
                            </td>
                          </tr>
                        ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Page owner view
  if (userRole === "page") {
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
    const [metaConnected, setMetaConnected] = useState(false);
    const [uploadPage, setUploadPage] = useState(0);
    const [selectedUploads, setSelectedUploads] = useState(new Set());
    const [bulkSubmitting, setBulkSubmitting] = useState(false);

    const uploadsPerPage = 10;
    const uploadsQ = useQuery({
      queryKey: ["page-uploads"],
      queryFn: () => fetchPageUploadsList(0, 1000)
    });

    const productsQ = useQuery({
      queryKey: ["page-products"],
      queryFn: () => fetchPageProducts(0, 100)
    });

    // Check Meta connection on mount
    useEffect(() => {
      checkMetaConnection()
        .then(setMetaConnected)
        .catch(() => setMetaConnected(false));
    }, []);

    const uploads = uploadsQ.data?.data ?? [];
    const products = productsQ.data?.data ?? [];
    const totalPages = Math.ceil(uploads.length / uploadsPerPage);
    const paginatedUploads = uploads.slice(uploadPage * uploadsPerPage, (uploadPage + 1) * uploadsPerPage);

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
      if (selectedUploads.size === paginatedUploads.length && paginatedUploads.length > 0) {
        setSelectedUploads(new Set());
      } else {
        setSelectedUploads(new Set(paginatedUploads.map(u => u.id)));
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
          {!metaConnected && (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4 flex items-start gap-3">
              <svg className="w-5 h-5 text-amber-600 dark:text-amber-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="text-sm font-medium text-amber-900 dark:text-amber-100">Meta Not Connected</p>
                <p className="text-xs text-amber-800 dark:text-amber-200 mt-1">
                  Your Messenger integration is still pending. Contact admin to connect Meta before selling.
                </p>
              </div>
            </div>
          )}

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

                <form onSubmit={handleSubmitForm} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Product Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.product_name}
                      onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Post Link <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="url"
                      required
                      value={formData.post_link}
                      onChange={(e) => setFormData({ ...formData, post_link: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Price</label>
                      <input
                        type="number"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Discount</label>
                      <input
                        type="number"
                        value={formData.discount_price}
                        onChange={(e) => setFormData({ ...formData, discount_price: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock</label>
                    <input
                      type="number"
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50 font-medium"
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
                  {selectedUploads.size > 0 && (
                    <span className="text-xs font-medium text-brand-600 dark:text-brand-400">
                      {selectedUploads.size} selected
                    </span>
                  )}
                </div>

                {selectedUploads.size > 0 && (
                  <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-500/10 rounded-lg flex gap-2">
                    <button
                      onClick={handleBulkSubmit}
                      disabled={bulkSubmitting}
                      className="flex-1 px-3 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 disabled:opacity-50"
                    >
                      {bulkSubmitting ? "Submitting..." : `📤 Submit ${selectedUploads.size} for Review`}
                    </button>
                  </div>
                )}

                {uploadsQ.error ? (
                  <div className="text-center py-8 text-red-600 dark:text-red-400">Error loading submissions: {uploadsQ.error.message}</div>
                ) : uploadsQ.isLoading ? (
                  <div className="text-gray-500">Loading...</div>
                ) : uploads.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No submissions yet</div>
                ) : (
                  <>
                    <div className="space-y-2 mb-4">
                      {paginatedUploads.map((upload) => (
                        <div key={upload.id} className={`p-4 border rounded-lg transition ${
                          selectedUploads.has(upload.id)
                            ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                            : "border-gray-200 dark:border-gray-700"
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
                                <p className="font-medium text-gray-900 dark:text-white">{upload.product_name}</p>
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
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">🎉 Live Products</h2>

              {productsQ.error ? (
                <div className="text-center py-8 text-red-600 dark:text-red-400">Error loading products: {productsQ.error.message}</div>
              ) : productsQ.isLoading ? (
                <div className="text-gray-500">Loading...</div>
              ) : products.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No live products yet</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {products.map((product) => (
                    <div key={product.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <p className="font-medium text-gray-900 dark:text-white">{product.product_name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{product.category}</p>
                      {product.price && (
                        <p className="text-sm font-medium text-gray-900 dark:text-white mt-2">
                          ৳{parseFloat(product.price).toFixed(0)}
                        </p>
                      )}
                      {product.stock && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Stock: {product.stock}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Layout>
    );
  }

  return <Layout><div className="text-center py-12">Not authorized</div></Layout>;
}
