import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  fetchPageUploadsList,
  fetchMySubscription,
  submitProductUpload,
  updateProductUpload,
  deleteProductUpload,
  submitProductForReview,
  uploadProductsCSV,
  bulkSubmitProductsForReview,
  streamPageJobProgress,
} from "../../api";
import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import { getProductValidationSummary } from "../../utils/tokenCalculator";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import { logInfo, logError } from "../../logger";

// review_status: pending | requested | live | rejected
function StatusBadge({ status }) {
  const cfg = {
    pending: {
      label: "Pending",
      cls: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
      dot: "bg-slate-400",
    },
    requested: {
      label: "Under Review",
      cls: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/50",
      dot: "bg-indigo-500 animate-pulse",
    },
    live: {
      label: "Live",
      cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/50",
      dot: "bg-emerald-500",
    },
    rejected: {
      label: "Rejected",
      cls: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50",
      dot: "bg-rose-500",
    },
  };
  const c = cfg[status] || cfg.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${c.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

const EMPTY_FORM = {
  product_name: "", post_link: "", category: "",
  description: "", price: "", discount_price: "", stock: "",
};

export default function ProductManagement() {
  const queryClient = useQueryClient();
  usePageOwnerAuth();

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: "", text: "" });
  const [validation, setValidation] = useState({ is_valid: true, errors: [], tokenData: null });

  const [csvUploading, setCsvUploading] = useState(false);
  const [csvMsg, setCsvMsg] = useState({ type: "", text: "" });
  const [csvJobId, setCsvJobId] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [bulkJobId, setBulkJobId] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);

  const uploadsQ = useQuery({
    queryKey: ["page-uploads"],
    queryFn: () => fetchPageUploadsList(0, 1000),
  });
  const subQ = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
    refetchInterval: 60_000,
  });

  const products = uploadsQ.data?.data ?? [];
  const sub = subQ.data;
  const slotsPurchased = sub?.product_slots_purchased ?? 0;
  const occupiedSlots = products.filter(p =>
    ["pending", "requested", "live"].includes(p.review_status)
  ).length;
  const slotsRemaining = Math.max(0, slotsPurchased - occupiedSlots);
  const noPlan = slotsPurchased === 0;
  const capReached = slotsPurchased > 0 && slotsRemaining <= 0;

  // SSE for CSV import progress
  useEffect(() => {
    if (!csvJobId) return;
    const stop = streamPageJobProgress(
      csvJobId,
      () => {},
      (data) => {
        const ok2 = (data.final_status || data.status) === "completed";
        const created = data.processed_items ?? 0;
        const failed = data.failed_items ?? 0;
        setCsvMsg({
          type: ok2 ? "success" : "error",
          text: ok2
            ? `✅ ${created} product(s) added${failed ? `, ${failed} failed` : ""}. Review them below and send for review when ready.`
            : `❌ Import failed: ${data.error_message || "unknown error"}`,
        });
        setCsvUploading(false);
        setCsvJobId(null);
        setTimeout(() => uploadsQ.refetch(), 1000);
      },
      (err) => {
        setCsvMsg({ type: "error", text: `❌ ${err}` });
        setCsvUploading(false);
        setCsvJobId(null);
      },
    );
    return () => stop();
  }, [csvJobId]);

  // SSE for bulk-submit progress
  useEffect(() => {
    if (!bulkJobId) return;
    const stop = streamPageJobProgress(
      bulkJobId,
      () => {},
      (data) => {
        const ok2 = (data.final_status || data.status) === "completed";
        setFormMsg({
          type: ok2 ? "success" : "error",
          text: ok2
            ? `✅ ${data.processed_items} product(s) submitted for review.`
            : `❌ Bulk submit failed: ${data.error_message || "unknown error"}`,
        });
        setSendingAll(false);
        setBulkJobId(null);
        setTimeout(() => uploadsQ.refetch(), 1000);
      },
      (err) => {
        setFormMsg({ type: "error", text: `❌ ${err}` });
        setSendingAll(false);
        setBulkJobId(null);
      },
    );
    return () => stop();
  }, [bulkJobId]);

  // Live products count for slot tracking but never appear in the upload table.
  // The table is for managing the upload pipeline (pending → requested → rejected).
  // Once a product is live it belongs to the live catalog, not the upload queue.
  const tableProducts = products.filter(p => p.review_status !== "live");

  const statusCounts = tableProducts.reduce((acc, p) => {
    acc[p.review_status] = (acc[p.review_status] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, {});

  const statusOrder = { rejected: 0, pending: 1, requested: 2 };
  const filtered = (statusFilter === "all" ? [...tableProducts] : tableProducts.filter(p => p.review_status === statusFilter))
    .sort((a, b) => (statusOrder[a.review_status] ?? 9) - (statusOrder[b.review_status] ?? 9));
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const pendingProducts = products.filter(p => p.review_status === "pending");

  const handleFormChange = (field, val) => {
    const next = { ...form, [field]: val };
    setForm(next);
    setValidation(getProductValidationSummary(next));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    const v = getProductValidationSummary(form);
    setValidation(v);
    if (!v.is_valid) {
      setFormMsg({ type: "error", text: "Fix validation errors above before saving." });
      return;
    }
    setSubmitting(true);
    setFormMsg({ type: "", text: "" });
    const payload = {
      product_name: form.product_name.trim(),
      post_link: form.post_link.trim(),
      category: form.category.trim() || null,
      description: form.description.trim() || null,
      price: form.price ? parseFloat(form.price) : null,
      discount_price: form.discount_price ? parseFloat(form.discount_price) : null,
      stock: form.stock ? parseInt(form.stock) : null,
    };
    try {
      if (editingId) {
        await updateProductUpload(editingId, payload);
        setFormMsg({ type: "success", text: "✅ Product updated." });
        setEditingId(null);
      } else {
        await submitProductUpload(payload);
        setFormMsg({ type: "success", text: "✅ Product added. Send for review when ready." });
      }
      setForm(EMPTY_FORM);
      await uploadsQ.refetch();
    } catch (err) {
      logError("[PRODUCT MGT] form submit failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Error saving product." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    const loaded = {
      product_name: product.product_name || "",
      post_link: product.post_link || "",
      category: product.category || "",
      description: product.description || "",
      price: product.price != null ? String(product.price) : "",
      discount_price: product.discount_price != null ? String(product.discount_price) : "",
      stock: product.stock != null ? String(product.stock) : "",
    };
    setForm(loaded);
    setValidation(getProductValidationSummary(loaded));
    setFormMsg({ type: "", text: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setValidation({ is_valid: true, errors: [], tokenData: null });
    setFormMsg({ type: "", text: "" });
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.product_name}"?`)) return;
    try {
      await deleteProductUpload(product.id);
      logInfo("[PRODUCT MGT] Product deleted", { id: product.id });
      await uploadsQ.refetch();
    } catch (err) {
      logError("[PRODUCT MGT] delete failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Delete failed." });
    }
  };

  const handleSendForReview = async (product) => {
    try {
      await submitProductForReview(product.id);
      logInfo("[PRODUCT MGT] Sent for review", { id: product.id });
      setFormMsg({ type: "success", text: `✅ "${product.product_name}" sent for review.` });
      await uploadsQ.refetch();
    } catch (err) {
      logError("[PRODUCT MGT] send for review failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Failed to send for review." });
    }
  };

  const handleSendAllForReview = async () => {
    if (pendingProducts.length === 0) return;
    setSendingAll(true);
    setFormMsg({ type: "", text: "" });
    try {
      const res = await bulkSubmitProductsForReview(pendingProducts.map(p => p.id));
      const jobId = res?.data?.job_id;
      if (jobId) {
        setBulkJobId(jobId);
      } else {
        setSendingAll(false);
        setFormMsg({ type: "success", text: `✅ ${res?.data?.submitted_count ?? 0} product(s) submitted for review.` });
        await uploadsQ.refetch();
      }
    } catch (err) {
      logError("[PRODUCT MGT] bulk submit failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Bulk submit failed." });
      setSendingAll(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setCsvUploading(true);
    setCsvMsg({ type: "", text: "" });
    try {
      const res = await uploadProductsCSV(file);
      const jobId = res?.data?.job_id;
      if (jobId) {
        setCsvJobId(jobId);
        const parseErrors = res.data.parse_errors?.length ?? 0;
        setCsvMsg({
          type: "info",
          text: `📥 Importing ${res.data.total_rows} row(s)…${parseErrors ? ` (${parseErrors} row(s) with parse errors will be skipped)` : ""}`,
        });
      } else {
        setCsvUploading(false);
        setCsvMsg({ type: "success", text: "✅ CSV uploaded." });
        await uploadsQ.refetch();
      }
    } catch (err) {
      logError("[PRODUCT MGT] CSV upload failed", { err: err.message });
      setCsvMsg({ type: "error", text: `❌ ${err.message || "CSV upload failed."}` });
      setCsvUploading(false);
    }
  };

  const msgClass = (type) =>
    type === "success" ? "text-emerald-600 dark:text-emerald-400"
    : type === "error" ? "text-rose-600 dark:text-rose-400"
    : "text-blue-600 dark:text-blue-400";

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

        {/* Plan slot bar */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Product Slots</span>
            <span className={`text-sm font-bold ${capReached ? "text-rose-500" : "text-emerald-600 dark:text-emerald-400"}`}>
              {noPlan ? "No plan active" : `${occupiedSlots} / ${slotsPurchased} used`}
            </span>
          </div>
          {!noPlan && (
            <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all ${capReached ? "bg-rose-500" : "bg-emerald-500"}`}
                style={{ width: `${Math.min(100, (occupiedSlots / slotsPurchased) * 100)}%` }}
              />
            </div>
          )}
          {noPlan && (
            <p className="text-xs text-gray-400 mt-1">Contact admin to activate your subscription.</p>
          )}
        </div>

        {/* Upload form */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">
            {editingId ? "Edit Product" : "Add Product"}
          </h2>

          {/* Slot cap / no-plan banner — shown above the form so it's obvious */}
          {!editingId && (noPlan || capReached) && (
            <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium border ${
              noPlan
                ? "bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400"
                : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400"
            }`}>
              {noPlan
                ? "No active plan — contact admin to assign a subscription before adding products."
                : "All product slots are in use. Delete a pending or rejected product, or ask admin to upgrade your plan."}
            </div>
          )}

          {/* Validation errors */}
          {validation.errors.length > 0 && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 space-y-1">
              {validation.errors.map((err, i) => (
                <p key={i} className="text-xs font-semibold text-rose-700 dark:text-rose-400">• {err.error}</p>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmitForm} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Product Name *</label>
                <input
                  maxLength={200}
                  className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
                    form.product_name.length > 200 ? "border-rose-400 dark:border-rose-600" : "border-gray-200 dark:border-gray-700"
                  }`}
                  placeholder="e.g. Honey Pure 500g"
                  value={form.product_name}
                  onChange={e => handleFormChange("product_name", e.target.value)}
                  disabled={submitting}
                  autoComplete="off"
                />
                <p className={`text-right text-[10px] mt-0.5 ${form.product_name.length > 200 ? "text-rose-500" : "text-gray-400"}`}>
                  {form.product_name.length}/200
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Post Link *</label>
                <input
                  maxLength={2048}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  placeholder="https://facebook.com/..."
                  value={form.post_link}
                  onChange={e => handleFormChange("post_link", e.target.value)}
                  disabled={submitting}
                  autoComplete="off"
                />
                <p className="text-right text-[10px] mt-0.5 text-gray-400">{form.post_link.length}/2048</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Category</label>
                <input
                  maxLength={100}
                  className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
                    form.category.length > 100 ? "border-rose-400 dark:border-rose-600" : "border-gray-200 dark:border-gray-700"
                  }`}
                  placeholder="e.g. Honey"
                  value={form.category}
                  onChange={e => handleFormChange("category", e.target.value)}
                  disabled={submitting}
                  autoComplete="off"
                />
                <p className={`text-right text-[10px] mt-0.5 ${form.category.length > 100 ? "text-rose-500" : "text-gray-400"}`}>
                  {form.category.length}/100
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Price (৳)</label>
                <input
                  autoComplete="off"
                  type="number" min="0" max="100000000" step="0.01"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  placeholder="0.00"
                  value={form.price}
                  onChange={e => handleFormChange("price", e.target.value)}
                  disabled={submitting}
                />
                <p className="text-[10px] mt-0.5 text-gray-400">Max ৳10,00,00,000</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Discount Price (৳)</label>
                <input
                  autoComplete="off"
                  type="number" min="0" step="0.01"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  placeholder="Optional — must be less than price"
                  value={form.discount_price}
                  onChange={e => handleFormChange("discount_price", e.target.value)}
                  disabled={submitting}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Stock</label>
                <input
                  autoComplete="off"
                  type="number" min="0" max="1000000"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  placeholder="0"
                  value={form.stock}
                  onChange={e => handleFormChange("stock", e.target.value)}
                  disabled={submitting}
                />
                <p className="text-[10px] mt-0.5 text-gray-400">Max 10,00,000 units</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Description</label>
              <textarea
                autoComplete="off"
                rows={3}
                maxLength={2500}
                className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none ${
                  form.description.length > 2500 ? "border-rose-400 dark:border-rose-600" : "border-gray-200 dark:border-gray-700"
                }`}
                placeholder="Product description — max 2500 characters (~625 tokens)"
                value={form.description}
                onChange={e => handleFormChange("description", e.target.value)}
                disabled={submitting}
              />
              <p className={`text-right text-[10px] mt-0.5 ${form.description.length > 2500 ? "text-rose-500" : "text-gray-400"}`}>
                {form.description.length}/2500
              </p>
            </div>

            {/* Token budget indicator */}
            {validation.tokenData && (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      !validation.tokenData.is_valid ? "bg-rose-500" :
                      validation.tokenData.total_tokens > 800 ? "bg-amber-400" : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, (validation.tokenData.total_tokens / 1000) * 100)}%` }}
                  />
                </div>
                <span className={`text-[10px] font-medium whitespace-nowrap ${
                  !validation.tokenData.is_valid ? "text-rose-500" :
                  validation.tokenData.total_tokens > 800 ? "text-amber-500" : "text-gray-400"
                }`}>
                  {validation.tokenData.total_tokens}/1000 tokens
                </span>
              </div>
            )}

            {formMsg.text && (
              <p className={`text-sm font-medium ${msgClass(formMsg.type)}`}>{formMsg.text}</p>
            )}
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting || !validation.is_valid || (!editingId && (noPlan || capReached))}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
              >
                {submitting ? (editingId ? "Saving…" : "Adding…") : (editingId ? "Save Changes" : "Add Product")}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* CSV import */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">Bulk Import via CSV</h2>
            {!noPlan && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                slotsRemaining === 0
                  ? "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                  : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
              }`}>
                {slotsRemaining} slot{slotsRemaining !== 1 ? "s" : ""} available
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Columns: <code className="font-mono">product_name, post_link, category, description, price, discount_price, stock</code>
            {!noPlan && slotsRemaining > 0 && (
              <span> — max <strong className="text-gray-600 dark:text-gray-300">{slotsRemaining}</strong> data rows (your remaining slots).</span>
            )}
          </p>
          <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-gray-400 dark:text-gray-500">
            <span>• <strong className="text-gray-600 dark:text-gray-400">product_name</strong> — required, max 200 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">post_link</strong> — required, https URL, max 2048 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">category</strong> — optional, max 100 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">description</strong> — optional, max 2500 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">price</strong> — optional, numeric (৳0–10,00,00,000)</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">discount_price</strong> — optional, must be &lt; price</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">stock</strong> — optional, integer 0–10,00,000</span>
            <span>• Total LLM token budget per row: max 1000 tokens</span>
          </div>
          <label className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
            csvUploading || noPlan || capReached
              ? "opacity-50 cursor-not-allowed border-gray-200 dark:border-gray-700 text-gray-400"
              : "border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30"
          }`}>
            {csvUploading ? (
              <>
                <span className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                Importing…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
                Upload CSV
              </>
            )}
            <input type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} disabled={csvUploading || noPlan || capReached} />
          </label>
          {csvMsg.text && (
            <p className={`text-sm font-medium mt-3 ${msgClass(csvMsg.type)}`}>{csvMsg.text}</p>
          )}
        </div>

        {/* Product list */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">
              Upload Queue
              {tableProducts.length > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-400">({tableProducts.length} in queue)</span>
              )}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {/* Status filter tabs — live products never appear here */}
              {[
                { key: "all", label: `All (${statusCounts.all || 0})` },
                { key: "pending", label: `Pending (${statusCounts.pending || 0})` },
                { key: "requested", label: `In Review (${statusCounts.requested || 0})` },
                { key: "rejected", label: `Rejected (${statusCounts.rejected || 0})` },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => { setStatusFilter(key); setPage(1); }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    statusFilter === key
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {label}
                </button>
              ))}
              {/* Send all pending button */}
              {pendingProducts.length > 0 && (
                <button
                  onClick={handleSendAllForReview}
                  disabled={sendingAll}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors"
                >
                  {sendingAll ? "Submitting…" : `Send All Pending (${pendingProducts.length})`}
                </button>
              )}
            </div>
          </div>

          {uploadsQ.isLoading ? (
            <div className="p-10 text-center text-sm text-gray-400">Loading…</div>
          ) : tableProducts.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-400">
              {products.length > 0
                ? "All your products are live — nothing left in the upload queue."
                : "No products yet. Add your first product above or import a CSV."}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-400">No products match this filter.</div>
          ) : (
            <>
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {paginated.map((product) => (
                  <div key={product.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                          {product.product_name}
                        </span>
                        <StatusBadge status={product.review_status} />
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-gray-400 dark:text-gray-500">
                        {product.category && <span>📂 {product.category}</span>}
                        {product.price != null && (
                          <span>৳ {Number(product.price).toLocaleString()}{product.discount_price ? ` → ${Number(product.discount_price).toLocaleString()}` : ""}</span>
                        )}
                        {product.stock != null && <span>📦 {product.stock} in stock</span>}
                      </div>
                      {product.review_status === "rejected" && product.rejection_reason && (
                        <div className="mt-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50">
                          <p className="text-xs text-rose-700 dark:text-rose-400">
                            <span className="font-semibold">Rejected: </span>{product.rejection_reason}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2 flex-shrink-0">
                      {product.review_status === "pending" && (
                        <>
                          <button
                            onClick={() => handleSendForReview(product)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                          >
                            Send for Review
                          </button>
                          <button
                            onClick={() => handleEdit(product)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(product)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          >
                            Delete
                          </button>
                        </>
                      )}
                      {product.review_status === "rejected" && (
                        <>
                          <button
                            onClick={() => handleEdit(product)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            Edit & Resubmit
                          </button>
                          <button
                            onClick={() => handleDelete(product)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          >
                            Delete
                          </button>
                        </>
                      )}
                      {product.post_link && (
                        <a
                          href={product.post_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                          Post ↗
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {filtered.length > PER_PAGE && (
                <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800">
                  <Pagination
                    currentPage={page}
                    totalPages={Math.ceil(filtered.length / PER_PAGE)}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
