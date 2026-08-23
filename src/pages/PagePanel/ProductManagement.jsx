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
  pollPageJobProgress,
  checkDuplicateUpload,
  mergeIntoLiveProduct,
} from "../../api";
import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import { getProductValidationSummary } from "../../utils/tokenCalculator";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import { logInfo, logWarn, logError } from "../../logger";

function StatusBadge({ status }) {
  const statusConfig = {
    draft: {
      label: "Draft",
      className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
      dot: "bg-slate-400",
    },
    submitted_for_review: {
      label: "Submitted",
      className: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/50",
      dot: "bg-indigo-500",
    },
    under_review: {
      label: "Under Review",
      className: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/50",
      dot: "bg-amber-500 animate-pulse",
    },
    approved: {
      label: "Approved",
      className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/50",
      dot: "bg-emerald-500",
    },
    rejected: {
      label: "Rejected",
      className: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50",
      dot: "bg-rose-500",
    },
    enriching: {
      label: "Processing",
      className: "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/50",
      dot: "bg-purple-500 animate-ping",
    },
    processing_failed: {
      label: "Not Published",
      className: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50",
      dot: "bg-rose-600",
    },
  };

  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${config.className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export default function ProductManagement() {
  const queryClient = useQueryClient();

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
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvMsg, setCsvMsg] = useState({ type: "", text: "" });
  const [uploadPage, setUploadPage] = useState(1);
  const [validation, setValidation] = useState({ is_valid: true, errors: [], tokenData: null });
  const [sendingAllProgress, setSendingAllProgress] = useState({ isProcessing: false, current: 0, total: 0 });
  const [bulkSubmitJob, setBulkSubmitJob] = useState(null);
  const [bulkSubmitProgress, setBulkSubmitProgress] = useState({});
  const [duplicateModal, setDuplicateModal] = useState(null);
  const [pendingSubmit, setPendingSubmit] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUploadIds, setSelectedUploadIds] = useState(new Set());
  const [csvJobId, setCsvJobId] = useState(null);
  const [csvJobProgress, setCsvJobProgress] = useState(null);

  const uploadsPerPage = 10;
  const uploadsQ = useQuery({
    queryKey: ["page-uploads"],
    queryFn: () => fetchPageUploadsList(0, 1000)
  });

  const uploads = uploadsQ.data?.data ?? [];

  const subscriptionQ = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
    refetchInterval: 60_000,
  });
  const sub = subscriptionQ.data;
  const inflightCount = uploads.filter((u) =>
    ["submitted_for_review", "under_review", "approved"].includes(u.submission_status)
  ).length;
  const slotsPurchased = sub?.product_slots_purchased ?? 0;
  const slotsUsedLive  = sub?.product_slots_used ?? 0;
  const projectedUsage = slotsUsedLive + inflightCount;
  const slotsRemaining = Math.max(0, slotsPurchased - projectedUsage);
  const overCap = projectedUsage > slotsPurchased;
  const capReached = slotsRemaining <= 0 && slotsPurchased > 0;
  const noPlan = slotsPurchased === 0;

  useEffect(() => {
    if (!bulkSubmitJob) return;

    const stopStreaming = streamPageJobProgress(
      bulkSubmitJob,
      (data) => {
        console.log("[BULK SUBMIT] Progress:", { processed: data.processed_items, total: data.total_items, percent: data.progress_percent });
        setBulkSubmitProgress(data);
      },
      (data) => {
        const resolvedStatus = data.final_status || data.status;
        const msg = resolvedStatus === "completed"
          ? `✅ All products submitted! ${data.processed_items} sent for admin review.`
          : `❌ Submission failed: ${data.error_message || "Unknown error"}`;
        logInfo("[PRODUCT MGT] Bulk submit complete", { resolvedStatus, processed: data.processed_items, msg });
        setBulkSubmitProgress(data);
        setFormMsg({ type: resolvedStatus === "completed" ? "success" : "error", text: msg });
        setSendingAllProgress({ isProcessing: false, current: 0, total: 0 });
        setBulkSubmitJob(null);
        setTimeout(() => uploadsQ.refetch(), 1500);
      },
      (error) => {
        logError("[PRODUCT MGT] Bulk submit stream error", { error: String(error) });
        setFormMsg({ type: "error", text: `❌ Error: ${error}` });
        setSendingAllProgress({ isProcessing: false, current: 0, total: 0 });
        setBulkSubmitJob(null);
      }
    );

    return () => stopStreaming();
  }, [bulkSubmitJob, uploadsQ]);

  useEffect(() => {
    if (!csvJobId) return;
    const stop = streamPageJobProgress(
      csvJobId,
      (data) => setCsvJobProgress(data),
      (data) => {
        const finalStatus = data.final_status || data.status;
        const created = data.processed_items ?? 0;
        const failed = data.failed_items ?? 0;
        const msg = finalStatus === "completed"
          ? `✅ CSV import done — ${created} draft(s) created${failed ? `, ${failed} failed` : ""}. Review + submit them when ready.`
          : `❌ CSV import ${finalStatus}: ${data.error_message || "unknown error"}`;
        logInfo("[PRODUCT MGT] CSV import complete", { finalStatus, created, failed });
        setCsvJobProgress(data);
        setCsvMsg({ type: finalStatus === "completed" ? "success" : "error", text: msg });
        setCsvUploading(false);
        setCsvJobId(null);
        setTimeout(() => uploadsQ.refetch(), 1200);
      },
      (error) => {
        logError("[PRODUCT MGT] CSV import stream error", { error: String(error) });
        setCsvMsg({ type: "error", text: `❌ CSV stream error: ${error}` });
        setCsvUploading(false);
        setCsvJobId(null);
      },
    );
    return () => stop();
  }, [csvJobId, uploadsQ]);

  const statusCounts = uploads.reduce((acc, u) => {
    const key = u.submission_status || "draft";
    acc[key] = (acc[key] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, {});
  const statusSortOrder = {
    rejected: 0,
    draft: 1,
    submitted_for_review: 2,
    under_review: 3,
    approved: 4,
    processing_failed: 5,
  };
  const filteredUploads = (statusFilter === "all"
    ? [...uploads]
    : uploads.filter(u => (u.submission_status || "draft") === statusFilter)
  ).sort((a, b) => {
    const rankA = statusSortOrder[a.submission_status || "draft"] ?? 99;
    const rankB = statusSortOrder[b.submission_status || "draft"] ?? 99;
    return rankA - rankB;
  });
  const paginatedUploads = filteredUploads.slice((uploadPage - 1) * uploadsPerPage, uploadPage * uploadsPerPage);

  const isSelectable = (u) => u.is_valid
    && (u.submission_status === "draft" || u.submission_status === "rejected");
  const selectableIds = filteredUploads.filter(isSelectable).map(u => u.id);
  const selectedSelectableIds = selectableIds.filter(id => selectedUploadIds.has(id));
  const allFilteredSelectableSelected = selectableIds.length > 0
    && selectableIds.every(id => selectedUploadIds.has(id));
  const toggleSelectId = (id) => {
    const next = new Set(selectedUploadIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedUploadIds(next);
  };
  const toggleSelectAllFiltered = () => {
    const next = new Set(selectedUploadIds);
    if (allFilteredSelectableSelected) selectableIds.forEach(id => next.delete(id));
    else selectableIds.forEach(id => next.add(id));
    setSelectedUploadIds(next);
  };
  const clearSelection = () => setSelectedUploadIds(new Set());

  const handleFormChange = (field, value) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);
    const validationResult = getProductValidationSummary(newFormData);
    setValidation(validationResult);
  };

  const _resetFormAfterSuccess = () => {
    setFormData({ product_name: "", post_link: "", category: "", description: "", price: "", discount_price: "", stock: "" });
    setValidation({ is_valid: true, errors: [], tokenData: null });
    setPendingSubmit(null);
    setDuplicateModal(null);
  };

  const _createOrUpdateDraft = async (cleanData) => {
    if (editingId) {
      await updateProductUpload(editingId, cleanData);
      logInfo("[PRODUCT MGT] Product updated", { uploadId: editingId });
      setFormMsg({ type: "success", text: "✅ Product updated" });
      setEditingId(null);
    } else {
      await submitProductUpload(cleanData);
      logInfo("[PRODUCT MGT] Product saved as draft", { product_name: cleanData.product_name });
      setFormMsg({ type: "success", text: "✅ Product saved as draft" });
    }
    _resetFormAfterSuccess();
    await uploadsQ.refetch();
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg({ type: "", text: "" });

    const validationResult = getProductValidationSummary(formData);
    if (!validationResult.is_valid) {
      setFormMsg({
        type: "error",
        text: "❌ Fix validation errors above before submitting"
      });
      setSubmitting(false);
      return;
    }

    const cleanData = {
      product_name: formData.product_name.trim(),
      post_link: formData.post_link.trim(),
      category: formData.category.trim() || null,
      description: formData.description.trim() || null,
      price: formData.price ? parseFloat(formData.price) : null,
      discount_price: formData.discount_price ? parseFloat(formData.discount_price) : null,
      stock: formData.stock ? parseInt(formData.stock) : null
    };

    logInfo("[PRODUCT MGT] Submitting product form", { editingId, product_name: cleanData.product_name });

    try {
      const dupRes = await checkDuplicateUpload(cleanData.product_name, editingId);
      if (dupRes?.duplicate) {
        logInfo("[PRODUCT MGT] Duplicate detected", {
          match_type: dupRes.duplicate.match_type,
          id: dupRes.duplicate.id,
        });
        setPendingSubmit(cleanData);
        setDuplicateModal(dupRes.duplicate);
        setSubmitting(false);
        return;
      }

      await _createOrUpdateDraft(cleanData);
    } catch (err) {
      logError("[PRODUCT MGT] Product form submit failed", { editingId, error: err.message });
      setFormMsg({ type: "error", text: err.message || "Error saving product" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicateCancel = () => {
    setDuplicateModal(null);
    setPendingSubmit(null);
  };

  const handleDuplicateCreateAnyway = async () => {
    if (!pendingSubmit) return;
    setSubmitting(true);
    try {
      await _createOrUpdateDraft(pendingSubmit);
    } catch (err) {
      logError("[PRODUCT MGT] Create-anyway after dup prompt failed", { error: err.message });
      setFormMsg({ type: "error", text: err.message || "Error saving product" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicateMergeLive = async () => {
    if (!pendingSubmit || !duplicateModal || duplicateModal.match_type !== "live_product") return;
    setSubmitting(true);
    try {
      await mergeIntoLiveProduct(duplicateModal.id, pendingSubmit);
      logInfo("[PRODUCT MGT] Merged into live product", { productId: duplicateModal.id });
      setFormMsg({ type: "success", text: `✅ Merged into existing live product '${duplicateModal.product_name}'.` });
      _resetFormAfterSuccess();
      setEditingId(null);
      await uploadsQ.refetch();
    } catch (err) {
      logError("[PRODUCT MGT] Merge into live product failed", { error: err.message });
      setFormMsg({ type: "error", text: err.message || "Merge failed" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicateEditDraft = () => {
    if (!duplicateModal || duplicateModal.match_type !== "upload") return;
    const target = uploads.find(u => u.id === duplicateModal.id);
    if (!target) {
      setFormMsg({ type: "error", text: "Existing draft not found in the list — refresh and try again." });
      handleDuplicateCancel();
      return;
    }
    handleEdit(target);
    setDuplicateModal(null);
    setPendingSubmit(null);
    setFormMsg({ type: "info", text: `📝 Editing existing '${target.product_name}' draft instead of creating a new one.` });
  };

  const handleDelete = async (uploadId) => {
    if (!confirm("Delete this product?")) return;
    logInfo("[PRODUCT MGT] Deleting upload", { uploadId });
    try {
      await deleteProductUpload(uploadId);
      logInfo("[PRODUCT MGT] Upload deleted", { uploadId });
      setFormMsg({ type: "success", text: "✅ Deleted" });
      await uploadsQ.refetch();
    } catch (err) {
      logError("[PRODUCT MGT] Delete upload failed", { uploadId, error: err.message });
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
    setFormMsg({ type: "", text: "" });
    try {
      await submitProductForReview(uploadId);
      logInfo("[PRODUCT MGT] Single submit for review succeeded", { uploadId });
      setFormMsg({ type: "success", text: "✅ Submitted for review" });
      await uploadsQ.refetch();
    } catch (err) {
      logError("[PRODUCT MGT] Single submit for review failed", { uploadId, error: err.message });
      setFormMsg({ type: "error", text: err.message });
    }
  };

  const _performBatchSubmit = async (uploadIds) => {
    if (!uploadIds || uploadIds.length === 0) return;
    setFormMsg({ type: "", text: "" });
    setSendingAllProgress({ isProcessing: true, current: 0, total: uploadIds.length });
    setFormMsg({ type: "info", text: `📤 Submitting ${uploadIds.length} product(s)…` });
    try {
      const result = await bulkSubmitProductsForReview(uploadIds);
      setBulkSubmitJob(result.data.job_id);
      clearSelection();
    } catch (err) {
      logError("[PRODUCT MGT] Batch submit failed to start", { error: err.message });
      setFormMsg({ type: "error", text: `❌ Failed to start submission: ${err.message}` });
      setSendingAllProgress({ isProcessing: false, current: 0, total: 0 });
    }
  };

  const handleSendAllValidProducts = () => {
    const validProducts = uploads.filter(u =>
      u.is_valid && (u.submission_status === "draft" || u.submission_status === "rejected")
    );
    if (validProducts.length === 0) {
      setFormMsg({
        type: "error",
        text: "❌ No valid products to send. Please fix validation errors first or check that products haven't already been submitted."
      });
      return;
    }
    _performBatchSubmit(validProducts.map(p => p.id));
  };

  const handleSubmitSelected = () => {
    let ids = Array.from(selectedUploadIds);
    if (ids.length === 0) {
      ids = selectableIds;
      if (ids.length === 0) {
        setFormMsg({ type: "error", text: "❌ Nothing to submit in the current view." });
        return;
      }
    }
    _performBatchSubmit(ids);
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
      logInfo("[PRODUCT MGT] CSV upload started", { filename: file.name, size: file.size });
      const result = await uploadProductsCSV(file);
      const { job_id, total_rows, parse_errors = [] } = result.data;
      logInfo("[PRODUCT MGT] CSV upload queued", { job_id, total_rows, parse_errors: parse_errors.length });
      e.target.value = '';
      setCsvMsg({
        type: "info",
        text: `📥 Queued — ${total_rows} row(s) importing in the background${parse_errors.length ? ` (${parse_errors.length} parse error(s))` : ""}.`,
      });
      setCsvJobProgress({ processed_items: 0, total_items: total_rows, failed_items: 0, status: "pending" });
      setCsvJobId(job_id);
    } catch (err) {
      logError("[PRODUCT MGT] CSV upload failed", { filename: file.name, error: err.message });
      setCsvMsg({ type: "error", text: err.message });
      setCsvUploading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Page Hero Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-2xl">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3.5 py-1 text-xs font-semibold text-brand-300 border border-brand-500/30 mb-3">
                Catalog Operations
              </span>
              <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-2">
                Product Management
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                Create new product submissions, perform bulk CSV imports, and manage your inventory for review.
              </p>
            </div>
          </div>
        </div>

        {/* Subscription Slot Indicator */}
        {subscriptionQ.isSuccess && (
          <div
            className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all ${
              noPlan
                ? "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60"
                : overCap
                ? "border-rose-300 dark:border-rose-900/50 bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200"
                : capReached
                ? "border-amber-300 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200"
                : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-lg ${
                  noPlan
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-500"
                    : overCap
                    ? "bg-rose-500/20 text-rose-600 dark:text-rose-400"
                    : capReached
                    ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                    : "bg-brand-500/10 text-brand-600 dark:text-brand-400"
                }`}
              >
                📊
              </div>
              <div className="text-sm">
                {noPlan ? (
                  <span className="text-slate-700 dark:text-slate-300">
                    <strong className="font-bold text-slate-900 dark:text-white">No plan attached.</strong> Ask admin to assign a BundlePack before uploading products.
                  </span>
                ) : overCap ? (
                  <span>
                    <strong className="font-bold">Over capacity by {projectedUsage - slotsPurchased}.</strong> {slotsUsedLive} live + {inflightCount} in review, only {slotsPurchased} slot(s) allowed.
                  </span>
                ) : capReached ? (
                  <span>
                    <strong className="font-bold">All {slotsPurchased} slots used.</strong> Delete a live product before submitting new items.
                  </span>
                ) : (
                  <span className="text-slate-700 dark:text-slate-300">
                    Product slots used: <strong className="text-slate-900 dark:text-white font-bold">{projectedUsage} / {slotsPurchased}</strong>
                    <span className="text-slate-500 dark:text-slate-400"> ({slotsUsedLive} live, {inflightCount} in review, {slotsRemaining} available)</span>
                    {sub?.bundle_pack_name && <span className="text-slate-400 dark:text-slate-500"> • Plan: {sub.bundle_pack_name}</span>}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Editor & CSV Upload */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>📝</span> {editingId ? "Edit Product" : "New Product"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      _resetFormAfterSuccess();
                    }}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {formMsg.text && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
                    formMsg.type === "success"
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50"
                      : formMsg.type === "warning"
                      ? "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50"
                      : formMsg.type === "info"
                      ? "bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/50"
                      : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50"
                  }`}
                >
                  {formMsg.text}
                </div>
              )}

              {/* Validation Errors */}
              {validation.errors.length > 0 && (
                <div className="p-3.5 rounded-2xl text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 space-y-1">
                  {validation.errors.map((err, i) => (
                    <div key={i} className="text-rose-700 dark:text-rose-400 font-semibold flex items-center gap-1.5">
                      <span>•</span> {err.error}
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitForm} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                    Product Name <span className="text-rose-500">*</span>
                  </label>
                  <input autoComplete="off"
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => handleFormChange("product_name", e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                    placeholder="Enter product name"
                  />
                  <div className="text-[10px] text-slate-400 text-right mt-1">
                    {formData.product_name.length}/200
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                    Post Link <span className="text-rose-500">*</span>
                  </label>
                  <input autoComplete="off"
                    type="url"
                    required
                    value={formData.post_link}
                    onChange={(e) => handleFormChange("post_link", e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Category</label>
                  <input autoComplete="off"
                    type="text"
                    value={formData.category}
                    onChange={(e) => handleFormChange("category", e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                    placeholder="e.g. Electronics, Fashion"
                  />
                  <div className="text-[10px] text-slate-400 text-right mt-1">
                    {formData.category.length}/100
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleFormChange("description", e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 resize-none transition-all"
                    placeholder="Describe product details..."
                  />
                  <div className="text-[10px] text-slate-400 text-right mt-1">
                    {formData.description.length}/2500
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Price (BDT)</label>
                    <input autoComplete="off"
                      type="number"
                      value={formData.price}
                      onChange={(e) => handleFormChange("price", e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Discount (BDT)</label>
                    <input autoComplete="off"
                      type="number"
                      value={formData.discount_price}
                      onChange={(e) => handleFormChange("discount_price", e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Stock</label>
                  <input autoComplete="off"
                    type="number"
                    value={formData.stock}
                    onChange={(e) => handleFormChange("stock", e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                    placeholder="Quantity"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !validation.is_valid}
                  className={`w-full py-3 px-4 rounded-2xl font-bold text-sm text-white shadow-md transition-all ${
                    !validation.is_valid
                      ? "bg-slate-400 dark:bg-slate-800 opacity-60 cursor-not-allowed shadow-none"
                      : "bg-brand-600 hover:bg-brand-500 active:scale-[0.98] shadow-brand-600/20"
                  }`}
                >
                  {submitting ? "Saving..." : editingId ? "Update Product" : "Save as Draft"}
                </button>
              </form>

              {/* CSV Upload Area */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>📦</span> Bulk CSV Import
                </h3>

                {csvMsg.text && (
                  <div
                    className={`p-3 rounded-2xl text-xs font-bold ${
                      csvMsg.type === "success"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                        : csvMsg.type === "info"
                        ? "bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300"
                        : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300"
                    }`}
                  >
                    {csvMsg.text}
                  </div>
                )}

                {csvJobProgress && csvJobId && (
                  <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800">
                    <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-brand-500 h-2 rounded-full transition-all duration-300"
                        style={{
                          width: `${
                            csvJobProgress.total_items
                              ? Math.round(
                                  ((csvJobProgress.processed_items + (csvJobProgress.failed_items || 0))
                                    / csvJobProgress.total_items) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Importing {(csvJobProgress.processed_items ?? 0) + (csvJobProgress.failed_items ?? 0)}/{csvJobProgress.total_items ?? 0} rows...
                    </p>
                  </div>
                )}

                <label className="block group cursor-pointer">
                  <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-center bg-slate-50/50 dark:bg-slate-900/40 group-hover:border-brand-500 dark:group-hover:border-brand-500 transition-all">
                    <input autoComplete="off"
                      type="file"
                      accept=".csv"
                      onChange={handleCSVUpload}
                      disabled={csvUploading}
                      className="hidden"
                    />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {csvUploading ? "Uploading CSV..." : "Click or drag CSV here"}
                      </p>
                      <p className="text-[10px] text-slate-400 leading-tight">
                        Required columns: product_name, post_link, category, description, price, discount_price, stock
                      </p>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Submissions & Management */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <span>📋</span> Submitted Products
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Manage drafts, submitted items, and review feedback.
                  </p>
                </div>
                {uploads.filter(u => u.is_valid).length > 0 && (
                  <span className="self-start sm:self-auto px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50">
                    {uploads.filter(u => u.is_valid).length}/{uploads.length} Valid Items
                  </span>
                )}
              </div>

              {/* Bulk Send Banner */}
              {uploads.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-900/10 via-indigo-900/10 to-purple-900/10 border border-purple-200/80 dark:border-purple-800/40 space-y-3">
                  {(() => {
                    const readyToSend = uploads.filter(u => u.is_valid && (u.submission_status === "draft" || u.submission_status === "rejected"));
                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-black uppercase tracking-wider text-purple-900 dark:text-purple-200">
                            Bulk Action: Send for Review
                          </p>
                          <span className="text-xs font-bold text-purple-700 dark:text-purple-300 bg-purple-500/10 px-2.5 py-0.5 rounded-full">
                            {readyToSend.length} Ready
                          </span>
                        </div>

                        {sendingAllProgress.isProcessing && (
                          <div className="space-y-1.5">
                            <div className="w-full bg-purple-200 dark:bg-purple-900/40 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-purple-600 h-2 rounded-full transition-all"
                                style={{
                                  width: `${(sendingAllProgress.current / sendingAllProgress.total) * 100}%`
                                }}
                              />
                            </div>
                            <p className="text-xs font-bold text-purple-700 dark:text-purple-300">
                              Processing: {sendingAllProgress.current}/{sendingAllProgress.total}...
                            </p>
                          </div>
                        )}

                        <button
                          onClick={handleSendAllValidProducts}
                          disabled={sendingAllProgress.isProcessing || readyToSend.length === 0}
                          className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-2xl shadow-md shadow-purple-600/20 disabled:opacity-50 transition-all active:scale-[0.98]"
                        >
                          {sendingAllProgress.isProcessing
                            ? `Submitting ${sendingAllProgress.current}/${sendingAllProgress.total}...`
                            : `Submit All ${readyToSend.length} Valid Products`}
                        </button>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* Status Filters */}
              {uploads.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: "all", label: "All Items" },
                    { key: "draft", label: "Drafts" },
                    { key: "rejected", label: "Rejected" },
                    { key: "submitted_for_review", label: "Submitted" },
                  ].map(chip => {
                    const count = statusCounts[chip.key] || 0;
                    const active = statusFilter === chip.key;
                    const disabled = chip.key !== "all" && count === 0;
                    return (
                      <button
                        key={chip.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => { setStatusFilter(chip.key); setUploadPage(1); clearSelection(); }}
                        className={`text-xs font-extrabold px-3.5 py-1.5 rounded-full border transition-all ${
                          active
                            ? "bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20"
                            : "bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                        } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
                      >
                        {chip.label} {chip.key === "all" ? `(${uploads.length})` : count > 0 ? `(${count})` : ""}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selection Action Toolbar */}
              {selectedSelectableIds.length > 0 && (
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-brand-500/10 border border-brand-500/30">
                  <span className="text-xs font-bold text-brand-900 dark:text-brand-200">
                    {selectedSelectableIds.length} item(s) selected
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:underline"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitSelected}
                      disabled={sendingAllProgress.isProcessing}
                      className="px-4 py-1.5 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                    >
                      {sendingAllProgress.isProcessing ? "Submitting..." : `Submit Selected (${selectedSelectableIds.length})`}
                    </button>
                  </div>
                </div>
              )}

              {/* Upload List */}
              {uploadsQ.error ? (
                <div className="text-center py-8 text-rose-500 font-bold text-sm">Error: {uploadsQ.error.message}</div>
              ) : uploadsQ.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : uploads.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">No submission records found.</div>
              ) : filteredUploads.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">No items match the selected status filter.</div>
              ) : (
                <div className="space-y-4">
                  {selectableIds.length > 0 && (
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                      <input autoComplete="off"
                        type="checkbox"
                        checked={allFilteredSelectableSelected}
                        onChange={toggleSelectAllFiltered}
                        className="rounded border-slate-300 dark:border-slate-700 text-brand-600 focus:ring-brand-500"
                      />
                      Select all submittable in this view ({selectableIds.length})
                    </label>
                  )}

                  <div className="space-y-3">
                    {paginatedUploads.map((upload) => (
                      <div
                        key={upload.id}
                        className={`p-4 rounded-2xl border transition-all space-y-3 ${
                          selectedUploadIds.has(upload.id)
                            ? "border-brand-500 bg-brand-500/[0.03] dark:bg-brand-500/[0.08]"
                            : upload.is_valid
                            ? "border-slate-200/80 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30 hover:border-slate-300"
                            : "border-rose-200 dark:border-rose-900/50 bg-rose-50/20 dark:bg-rose-950/20"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            {isSelectable(upload) ? (
                              <input autoComplete="off"
                                type="checkbox"
                                checked={selectedUploadIds.has(upload.id)}
                                onChange={() => toggleSelectId(upload.id)}
                                className="mt-1 rounded border-slate-300 dark:border-slate-700 text-brand-600 focus:ring-brand-500"
                              />
                            ) : (
                              <div className="w-4 h-4 mt-1" />
                            )}
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-extrabold text-slate-900 dark:text-white text-sm truncate">
                                  {upload.product_name}
                                </h4>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                    upload.is_valid
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                      : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                                  }`}
                                >
                                  {upload.is_valid ? "Valid" : "Invalid"}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {upload.category && `${upload.category} • `}
                                <a href={upload.post_link} target="_blank" rel="noreferrer" className="hover:underline text-brand-600 dark:text-brand-400">
                                  {upload.post_link}
                                </a>
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={upload.submission_status || "draft"} />
                        </div>

                        {/* Card Actions */}
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                          {upload.submission_status === "processing_failed" && (
                            <button
                              onClick={() => handleDelete(upload.id)}
                              className="px-3 py-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                            >
                              Delete
                            </button>
                          )}
                          {(upload.submission_status === "draft" || upload.submission_status === "rejected") && (
                            <>
                              <button
                                onClick={() => handleEdit(upload)}
                                className="px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(upload.id)}
                                className="px-3 py-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                              >
                                Delete
                              </button>
                              {upload.is_valid && (
                                <button
                                  onClick={() => handleSubmitForReview(upload.id)}
                                  className="px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
                                >
                                  Submit
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        {/* Error Context Messaging */}
                        {upload.rejection_reason && (
                          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 font-medium border border-rose-200/60 dark:border-rose-900/40">
                            <strong>Feedback:</strong> {upload.rejection_reason}
                          </div>
                        )}

                        {!upload.is_valid && upload.validation_errors && (
                          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 space-y-1 border border-rose-200/60 dark:border-rose-900/40">
                            {upload.validation_errors.map((err, i) => (
                              <div key={i}>• <strong>{err.field}:</strong> {err.error}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <Pagination
                    currentPage={uploadPage}
                    totalItems={filteredUploads.length}
                    pageSize={uploadsPerPage}
                    onPageChange={setUploadPage}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Duplicate Dialog Modal */}
      {duplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden space-y-5 p-6">
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>⚠️</span> Duplicate Product Detected
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                A matching product name already exists in your records.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                  {duplicateModal.product_name}
                </span>
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {duplicateModal.match_type === "live_product" ? "Live Catalog" : `Upload (${duplicateModal.submission_status})`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div><span className="font-bold">Category:</span> {duplicateModal.category || "—"}</div>
                <div><span className="font-bold">Price:</span> {duplicateModal.price ?? "—"} BDT</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleDuplicateCancel}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDuplicateCreateAnyway}
                disabled={submitting}
                className="px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
              >
                Create as New
              </button>
              {duplicateModal.match_type === "live_product" && (
                <button
                  type="button"
                  onClick={handleDuplicateMergeLive}
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow-md"
                >
                  {submitting ? "Merging..." : "Merge Live Item"}
                </button>
              )}
              {duplicateModal.match_type === "upload" &&
                (duplicateModal.submission_status === "draft" || duplicateModal.submission_status === "rejected") && (
                <button
                  type="button"
                  onClick={handleDuplicateEditDraft}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow-md"
                >
                  Edit Existing Draft
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}