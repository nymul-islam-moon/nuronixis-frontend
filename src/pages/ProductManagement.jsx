import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  fetchPageUploadsList,
  fetchMySubscription,
  submitProductUpload,
  updateProductUpload,
  deleteProductUpload,
  submitProductForReview,
  fetchPageProducts,
  uploadProductsCSV,
  bulkSubmitProductsForReview,
  streamPageJobProgress,
  pollPageJobProgress,
  checkDuplicateUpload,
  mergeIntoLiveProduct,
  estimateUploadsCost,
} from "../api";
import { usePageOwnerAuth } from "../hooks/usePageOwnerAuth";
import { getProductValidationSummary } from "../utils/tokenCalculator";
import Layout from "../components/Layout";
import { logInfo, logWarn, logError } from "../logger";

function StatusBadge({ status }) {
  const statusColors = {
    draft: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
    submitted_for_review: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400",
    under_review: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    approved: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400",
    rejected: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
    enriching: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400",
    processing_failed: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
  };
  const colors = statusColors[status] || statusColors.draft;
  const statusLabels = {
    draft: "Draft",
    submitted_for_review: "Submitted",
    under_review: "Under Review",
    approved: "Approved",
    rejected: "Rejected",
    enriching: "Processing",
    processing_failed: "Not Published",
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
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvMsg, setCsvMsg] = useState({ type: "", text: "" });
  const [uploadPage, setUploadPage] = useState(0);
  const [validation, setValidation] = useState({ is_valid: true, errors: [], tokenData: null });
  const [sendingAllProgress, setSendingAllProgress] = useState({ isProcessing: false, current: 0, total: 0 });
  const [bulkSubmitJob, setBulkSubmitJob] = useState(null);
  const [bulkSubmitProgress, setBulkSubmitProgress] = useState({});
  // S7.M2 — duplicate detection prompt state. `pendingSubmit` freezes the
  // form data being submitted so "create as new anyway" can bypass the check.
  const [duplicateModal, setDuplicateModal] = useState(null);
  const [pendingSubmit, setPendingSubmit] = useState(null);
  // S7.M3 — status filter chip + per-row selection for batch resubmit.
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUploadIds, setSelectedUploadIds] = useState(new Set());
  // S7.M4 — Gate G4 cost preview before any submit-for-review call.
  // `costPreview` holds the API response + the list of ids that will be
  // submitted on confirm.
  const [costPreview, setCostPreview] = useState(null);
  const [costPreviewLoading, setCostPreviewLoading] = useState(false);
  // S7.M5 — async CSV import progress (uses the shared JobTracker SSE
  // stream, same pattern as the bulk-submit job above).
  const [csvJobId, setCsvJobId] = useState(null);
  const [csvJobProgress, setCsvJobProgress] = useState(null);

  const uploadsPerPage = 10;
  const uploadsQ = useQuery({
    queryKey: ["page-uploads"],
    queryFn: () => fetchPageUploadsList(0, 1000)
  });

  const liveProductsQ = useQuery({
    queryKey: ["page-live-products"],
    queryFn: () => fetchPageProducts(0, 1000)
  });

  const uploads = uploadsQ.data?.data ?? [];
  const liveProducts = liveProductsQ.data?.data?.items ?? [];

  // S6 slot-cap indicator — read the merchant's own subscription snapshot so
  // the UI can warn before submits get rejected by the backend gate.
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

  // Setup real-time job progress (SSE with fallback to polling) for bulk submit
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

  // S7.M5 — CSV import job progress stream. Same shape as the bulk-submit
  // SSE hook above; separate state so a page owner can start a CSV import
  // and a bulk submit in parallel without progress bars trampling each other.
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

  // S7.M3 — status filter + selection derived from uploads.
  const statusCounts = uploads.reduce((acc, u) => {
    const key = u.submission_status || "draft";
    acc[key] = (acc[key] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, {});
  const filteredUploads = statusFilter === "all"
    ? uploads
    : uploads.filter(u => (u.submission_status || "draft") === statusFilter);
  const totalPages = Math.ceil(filteredUploads.length / uploadsPerPage);
  const paginatedUploads = filteredUploads.slice(uploadPage * uploadsPerPage, (uploadPage + 1) * uploadsPerPage);

  // Only rows in draft OR rejected + valid can be submitted — the checkbox
  // is only actionable on those, matching the backend allow-list.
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


  // Validate form on any change
  const handleFormChange = (field, value) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    // Real-time validation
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
      // S7.M2 — before creating a new draft, ask the backend whether a
      // product with this name already exists (live product OR active
      // upload). When editing, exclude the current upload id so we don't
      // match ourselves.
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

  // ── Duplicate-merge dialog actions ──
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
      await Promise.all([uploadsQ.refetch(), liveProductsQ.refetch()]);
    } catch (err) {
      logError("[PRODUCT MGT] Merge into live product failed", { error: err.message });
      setFormMsg({ type: "error", text: err.message || "Merge failed" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicateEditDraft = () => {
    // Match is an existing draft/rejected upload — load it into the form so
    // the page owner edits that row instead of creating a second one.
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

  // S7.M4 — every submit path routes through Gate G4: fetch cost estimate
  // first, show modal, act on confirm. `mode` distinguishes single-row
  // submit (via submitProductForReview per id) from the batch flow
  // (bulkSubmitProductsForReview → SSE progress).
  const _openCostPreview = async (uploadIds, mode) => {
    if (!uploadIds || uploadIds.length === 0) return;
    setCostPreviewLoading(true);
    setFormMsg({ type: "", text: "" });
    try {
      const estimate = await estimateUploadsCost(uploadIds);
      setCostPreview({ estimate, uploadIds, mode });
    } catch (err) {
      logError("[PRODUCT MGT] Cost estimate failed", { error: err.message });
      setFormMsg({ type: "error", text: `❌ Cost preview failed: ${err.message}` });
    } finally {
      setCostPreviewLoading(false);
    }
  };

  const handleSubmitForReview = (uploadId) => {
    _openCostPreview([uploadId], "single");
  };

  const _performSingleSubmit = async (uploadId) => {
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

  const handleCostPreviewCancel = () => setCostPreview(null);

  const handleCostPreviewConfirm = async () => {
    if (!costPreview) return;
    const { uploadIds, mode, estimate } = costPreview;
    const eligibleIds = (estimate.items || []).map(i => i.upload_id);
    setCostPreview(null);
    if (eligibleIds.length === 0) {
      setFormMsg({ type: "error", text: "❌ Nothing eligible to submit." });
      return;
    }
    if (mode === "single") {
      await _performSingleSubmit(eligibleIds[0]);
      return;
    }
    // batch path
    setSendingAllProgress({ isProcessing: true, current: 0, total: eligibleIds.length });
    setFormMsg({ type: "info", text: `📤 Submitting ${eligibleIds.length} product(s)…` });
    try {
      const result = await bulkSubmitProductsForReview(eligibleIds);
      setBulkSubmitJob(result.data.job_id);
      clearSelection();
    } catch (err) {
      logError("[PRODUCT MGT] Batch submit failed to start", { error: err.message });
      setFormMsg({ type: "error", text: `❌ Failed to start submission: ${err.message}` });
      setSendingAllProgress({ isProcessing: false, current: 0, total: 0 });
    }
    // suppress unused warning — uploadIds vs eligibleIds distinction is intentional
    void uploadIds;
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
    // S7.M4: go through cost preview before starting the bulk job.
    _openCostPreview(validProducts.map(p => p.id), "batch");
  };

  // S7.M3 — batch resubmit of picked rows (drafts + rejected mixed OK).
  // Falls back to "all matching the current filter" when no explicit
  // selection so the Rejected chip → one-tap resubmit flow keeps working.
  // S7.M4: routed through cost preview (Gate G4) before actually enqueueing.
  const handleSubmitSelected = () => {
    let ids = Array.from(selectedUploadIds);
    if (ids.length === 0) {
      ids = selectableIds;
      if (ids.length === 0) {
        setFormMsg({ type: "error", text: "❌ Nothing to submit in the current view." });
        return;
      }
    }
    _openCostPreview(ids, "batch");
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
      // S7.M5 — endpoint now returns {job_id, total_rows, parse_errors}
      // instead of {created, errors}. Subscribe to the SSE stream to
      // surface per-row progress.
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
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Product Management</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Upload and manage your products.
          </p>
        </div>

        {/* S6 slot-cap indicator */}
        {subscriptionQ.isSuccess && (
          <div className={[
            "rounded-xl border p-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between",
            noPlan
              ? "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-white/[0.02]"
              : overCap
              ? "border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10"
              : capReached
              ? "border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10"
              : "border-gray-200 dark:border-gray-700 bg-white dark:bg-white/[0.03]",
          ].join(" ")}>
            <div className="text-sm">
              {noPlan ? (
                <span className="text-gray-700 dark:text-gray-300">
                  <strong>No plan attached.</strong> Ask admin to assign a BundlePack before uploading products.
                </span>
              ) : overCap ? (
                <span className="text-red-800 dark:text-red-300">
                  <strong>Over the cap by {projectedUsage - slotsPurchased}.</strong> {slotsUsedLive} live + {inflightCount} in review, only {slotsPurchased} slot(s) available. Delete or wait for enrichment to complete.
                </span>
              ) : capReached ? (
                <span className="text-amber-800 dark:text-amber-300">
                  <strong>All {slotsPurchased} product slot(s) used.</strong> Delete a live product before submitting new ones.
                </span>
              ) : (
                <span className="text-gray-700 dark:text-gray-300">
                  Product slots: <strong>{projectedUsage} / {slotsPurchased}</strong>
                  <span className="text-gray-500 dark:text-gray-400"> ({slotsUsedLive} live, {inflightCount} in review, {slotsRemaining} free)</span>
                  {sub?.bundle_pack_name && <span className="text-gray-400 dark:text-gray-500"> · plan: {sub.bundle_pack_name}</span>}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">📝 New Product</h2>

              {formMsg.text && (
                <div
                  className={`p-3 rounded-lg text-sm mb-4 ${
                    formMsg.type === "success"
                      ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                      : formMsg.type === "warning"
                      ? "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      : formMsg.type === "info"
                      ? "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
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
                    className="h-11 w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800"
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
                    className="h-11 w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800"
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => handleFormChange("category", e.target.value)}
                    className="h-11 w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800"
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
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800 resize-none"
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
                      className="h-11 w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800"
                      placeholder="0-100,000,000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Discount (BDT)</label>
                    <input
                      type="number"
                      value={formData.discount_price}
                      onChange={(e) => handleFormChange("discount_price", e.target.value)}
                      className="h-11 w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800"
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
                    className="h-11 w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-300 dark:focus:border-brand-800"
                    placeholder="0-1,000,000"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !validation.is_valid}
                  className={`w-full h-11 px-4 py-2.5 text-white rounded-lg font-medium transition ${
                    !validation.is_valid
                      ? "bg-gray-400 cursor-not-allowed opacity-50"
                      : "bg-brand-500 hover:bg-brand-600 shadow-sm"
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
                        : csvMsg.type === "warning"
                        ? "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400"
                        : csvMsg.type === "info"
                        ? "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
                        : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                    }`}
                  >
                    {csvMsg.text}
                  </div>
                )}

                {/* S7.M5 — per-row CSV import progress. Driven off the
                    JobTracker items_progress stream shared with bulk-submit. */}
                {csvJobProgress && csvJobId && (
                  <div className="mb-3 space-y-2">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-500 h-2 rounded-full transition-all"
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
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Importing {(csvJobProgress.processed_items ?? 0) + (csvJobProgress.failed_items ?? 0)}/{csvJobProgress.total_items ?? 0} rows
                      {csvJobProgress.failed_items ? ` (${csvJobProgress.failed_items} failed)` : ""}…
                    </p>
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
                </div>
              </div>

              {/* Send All Valid Products Section */}
              {uploads.length > 0 && (
                <div className="mb-4 p-3 bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 rounded-lg space-y-3">
                  {(() => {
                    const readyToSend = uploads.filter(u => u.is_valid && (u.submission_status === "draft" || u.submission_status === "rejected"));
                    return (
                      <>
                        <p className="text-sm font-medium text-purple-900 dark:text-purple-100">
                          📤 Send Valid Products for Review ({readyToSend.length}/{uploads.length} ready)
                        </p>
                        {readyToSend.length < uploads.filter(u => u.is_valid).length && (
                          <p className="text-xs text-purple-600 dark:text-purple-300">
                            💡 {uploads.filter(u => u.is_valid && (u.submission_status !== "draft" && u.submission_status !== "rejected")).length} product(s) already submitted/approved
                          </p>
                        )}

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
                          disabled={sendingAllProgress.isProcessing || readyToSend.length === 0}
                          className="w-full h-11 px-4 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 shadow-sm transition"
                        >
                          {sendingAllProgress.isProcessing
                            ? `Sending... ${sendingAllProgress.current}/${sendingAllProgress.total}`
                            : `📤 Send ${readyToSend.length} Valid Products for Review`}
                        </button>
                        <p className="text-xs text-purple-700 dark:text-purple-300">
                          ℹ️ Sends only valid products in draft/rejected status. Invalid ones need to be fixed first.
                        </p>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* S7.M3 — status filter chips. Click "Rejected" to see just
                  the rows the admin sent back for fixes, then use the row
                  checkboxes + "Submit selected" bar below to batch-resubmit. */}
              {uploads.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  {[
                    { key: "all", label: "All" },
                    { key: "draft", label: "Draft" },
                    { key: "rejected", label: "Rejected" },
                    { key: "submitted_for_review", label: "Submitted" },
                    { key: "under_review", label: "Under review" },
                    { key: "enriching", label: "Processing" },
                    { key: "processing_failed", label: "Not published" },
                  ].map(chip => {
                    const count = statusCounts[chip.key] || 0;
                    const active = statusFilter === chip.key;
                    const disabled = chip.key !== "all" && count === 0;
                    return (
                      <button
                        key={chip.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => { setStatusFilter(chip.key); setUploadPage(0); clearSelection(); }}
                        className={`text-xs font-medium px-3 py-1.5 rounded-full border transition ${
                          active
                            ? "bg-brand-500 text-white border-brand-500"
                            : "bg-white dark:bg-white/[0.03] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/10"
                        } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
                      >
                        {chip.label} {chip.key === "all" ? `(${uploads.length})` : count > 0 ? `(${count})` : ""}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* S7.M3 — sticky selection bar (only when ≥1 selectable
                  row is checked). Wraps the existing bulk-submit job so the
                  same SSE progress + success handling applies. */}
              {selectedSelectableIds.length > 0 && (
                <div className="mb-4 flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/30">
                  <div className="text-sm text-brand-800 dark:text-brand-100">
                    <span className="font-medium">{selectedSelectableIds.length}</span> selected
                    {statusFilter === "rejected" && " (all rejected — fix + resubmit)"}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-xs h-9 px-3 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-white/5"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitSelected}
                      disabled={sendingAllProgress.isProcessing}
                      className="text-xs h-9 px-3 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-medium disabled:opacity-50"
                    >
                      {sendingAllProgress.isProcessing
                        ? "Submitting…"
                        : `📤 Submit ${selectedSelectableIds.length} selected`}
                    </button>
                  </div>
                </div>
              )}

              {uploadsQ.error ? (
                <div className="text-center py-8 text-red-600 dark:text-red-400">Error: {uploadsQ.error.message}</div>
              ) : uploadsQ.isLoading ? (
                <div className="text-gray-500">Loading...</div>
              ) : uploads.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No submissions yet</div>
              ) : filteredUploads.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No submissions match this filter.
                </div>
              ) : (
                <>
                  {/* S7.M3 — select-all-in-filter header */}
                  {selectableIds.length > 0 && (
                    <label className="mb-2 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allFilteredSelectableSelected}
                        onChange={toggleSelectAllFiltered}
                        className="rounded border-gray-300 dark:border-gray-700"
                      />
                      Select all {selectableIds.length} submittable in this view
                    </label>
                  )}
                  <div className="space-y-2 mb-4">
                    {paginatedUploads.map((upload) => (
                      <div key={upload.id} className={`p-4 border rounded-lg transition ${
                        upload.is_valid
                          ? "border-green-200 dark:border-green-800 bg-green-50/30 dark:bg-green-500/10"
                          : "border-red-200 dark:border-red-800 bg-red-50/30 dark:bg-red-500/10"
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 flex items-start gap-3">
                            {/* S7.M3 — checkbox is only interactive on rows
                                the backend allows (draft + rejected + valid). */}
                            {isSelectable(upload) ? (
                              <input
                                type="checkbox"
                                checked={selectedUploadIds.has(upload.id)}
                                onChange={() => toggleSelectId(upload.id)}
                                className="mt-1 rounded border-gray-300 dark:border-gray-700"
                                aria-label={`Select ${upload.product_name}`}
                              />
                            ) : (
                              <span className="w-4 h-4 mt-1 inline-block" />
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
                          {upload.submission_status === "processing_failed" && (
                            <button
                              onClick={() => handleDelete(upload.id)}
                              className="text-xs px-2 py-1 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded hover:bg-red-100 dark:hover:bg-red-500/20"
                            >
                              Delete
                            </button>
                          )}
                          {(upload.submission_status === "draft" || upload.submission_status === "rejected") && (
                            <>
                              <button
                                onClick={() => handleEdit(upload)}
                                className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 dark:hover:bg-blue-500/20"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(upload.id)}
                                className="text-xs px-2 py-1 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded hover:bg-red-100 dark:hover:bg-red-500/20"
                              >
                                Delete
                              </button>
                              {upload.is_valid && (
                                <button
                                  onClick={() => handleSubmitForReview(upload.id)}
                                  className="text-xs px-2 py-1 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 rounded hover:bg-green-100 dark:hover:bg-green-500/20"
                                >
                                  Submit
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        {upload.submission_status === "processing_failed" && (
                          <div className="mt-3 p-2 bg-red-50 dark:bg-red-500/10 rounded text-xs text-red-700 dark:text-red-400">
                            This product could not be published. Please contact support or delete and re-upload.
                          </div>
                        )}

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

          {/* Live Products Section */}
          {liveProducts.length > 0 && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-500/5 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-emerald-900 dark:text-emerald-100">🎉 Published Products</h2>
                <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  {liveProducts.length} {liveProducts.length === 1 ? "product" : "products"} live
                </span>
              </div>

              <div className="space-y-2">
                {liveProducts.map((product) => (
                  <div key={product.id} className="p-4 bg-white dark:bg-white/10 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:shadow-md transition">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 dark:text-white">{product.product_name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{product.category || "Uncategorized"}</p>
                        {product.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2 line-clamp-2">{product.description}</p>
                        )}
                      </div>
                      <div className="ml-4 text-right">
                        <span className="inline-block px-3 py-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium rounded-full">
                          🎉 Live
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

      </div>

      {/* S7.M2 — duplicate product prompt (rendered outside the grid so the
          backdrop covers the full page). */}
      {/* S7.M4 — Gate G4: cost preview modal (always shown before any
          submit-for-review call). Empty eligible list is still rendered so
          the user sees which rows were skipped and why. */}
      {(costPreview || costPreviewLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                💰 Cost preview
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Estimated LLM + embedding cost before you submit for admin review.
              </p>
            </div>

            <div className="px-6 py-4 space-y-3 overflow-y-auto">
              {costPreviewLoading || !costPreview ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Estimating…</p>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Eligible</p>
                      <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                        {costPreview.estimate.counts.eligible}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Est. tokens</p>
                      <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                        {costPreview.estimate.total_estimated_tokens.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Est. cost</p>
                      <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                        ৳{costPreview.estimate.total_estimated_cost_bdt.toFixed(4)}
                      </p>
                      <p className="text-xs text-gray-400">
                        (${costPreview.estimate.total_estimated_cost_usd.toFixed(6)})
                      </p>
                    </div>
                  </div>

                  {costPreview.estimate.items.length > 0 && (
                    <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
                      <div className="max-h-48 overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50 dark:bg-white/[0.03] text-gray-500 dark:text-gray-400 sticky top-0">
                            <tr>
                              <th className="text-left px-3 py-2">Product</th>
                              <th className="text-right px-3 py-2">Tokens</th>
                              <th className="text-right px-3 py-2">BDT</th>
                            </tr>
                          </thead>
                          <tbody className="text-gray-700 dark:text-gray-300">
                            {costPreview.estimate.items.map(item => (
                              <tr key={item.upload_id} className="border-t border-gray-100 dark:border-gray-800">
                                <td className="px-3 py-1.5 truncate max-w-[220px]">{item.product_name}</td>
                                <td className="px-3 py-1.5 text-right">{item.estimated_tokens.toLocaleString()}</td>
                                <td className="px-3 py-1.5 text-right">৳{item.estimated_cost_bdt.toFixed(4)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {costPreview.estimate.skipped.length > 0 && (
                    <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                      <p className="font-medium mb-1">
                        ⚠️ {costPreview.estimate.skipped.length} item(s) will be skipped
                      </p>
                      <ul className="list-disc list-inside space-y-0.5">
                        {costPreview.estimate.skipped.slice(0, 5).map(s => (
                          <li key={s.upload_id}>
                            <span className="font-mono">{s.upload_id.slice(0, 8)}…</span> — {s.reason.replace(/_/g, " ")}
                          </li>
                        ))}
                        {costPreview.estimate.skipped.length > 5 && (
                          <li>… and {costPreview.estimate.skipped.length - 5} more</li>
                        )}
                      </ul>
                    </div>
                  )}

                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Prices via tiktoken (gpt-4o-mini rates + text-embedding-3-small). Actual cost may vary slightly based on final LLM output length.
                  </p>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCostPreviewCancel}
                className="h-10 px-4 rounded-lg border border-gray-300 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCostPreviewConfirm}
                disabled={costPreviewLoading || !costPreview || costPreview.estimate.counts.eligible === 0}
                className="h-10 px-4 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium disabled:opacity-50"
              >
                Confirm &amp; submit
              </button>
            </div>
          </div>
        </div>
      )}

      {duplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                ⚠️ Duplicate product on this page
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                A product with this name already exists — pick how to handle it.
              </p>
            </div>

            <div className="px-6 py-4 space-y-3">
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.03] p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    {duplicateModal.product_name}
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    duplicateModal.match_type === "live_product"
                      ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                      : "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300"
                  }`}>
                    {duplicateModal.match_type === "live_product"
                      ? "🎉 Live product"
                      : `📝 Upload — ${duplicateModal.submission_status}`}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
                  <div><span className="font-medium">Category:</span> {duplicateModal.category || "—"}</div>
                  <div><span className="font-medium">Price:</span> {duplicateModal.price ?? "—"}</div>
                  <div><span className="font-medium">Stock:</span> {duplicateModal.stock ?? "—"}</div>
                  <div className="truncate"><span className="font-medium">Post:</span> {duplicateModal.post_link || "—"}</div>
                </div>
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400">
                {duplicateModal.match_type === "live_product"
                  ? "Merge updates the live product's fields with what you just entered. Its name is preserved."
                  : duplicateModal.submission_status === "draft" || duplicateModal.submission_status === "rejected"
                    ? "Edit the existing draft instead of creating a second one — same fields, single row."
                    : "This upload is already with admin. You can only create a new draft alongside it, or cancel."}
              </p>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleDuplicateCancel}
                className="h-10 px-4 rounded-lg border border-gray-300 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDuplicateCreateAnyway}
                disabled={submitting}
                className="h-10 px-4 rounded-lg border border-amber-300 dark:border-amber-800 text-sm text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 disabled:opacity-50"
              >
                Create as new anyway
              </button>
              {duplicateModal.match_type === "live_product" && (
                <button
                  type="button"
                  onClick={handleDuplicateMergeLive}
                  disabled={submitting}
                  className="h-10 px-4 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium disabled:opacity-50"
                >
                  {submitting ? "Merging…" : "Merge into live product"}
                </button>
              )}
              {duplicateModal.match_type === "upload"
                && (duplicateModal.submission_status === "draft" || duplicateModal.submission_status === "rejected") && (
                <button
                  type="button"
                  onClick={handleDuplicateEditDraft}
                  className="h-10 px-4 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium"
                >
                  Edit existing draft
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
