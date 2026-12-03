import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApprovalJobs } from "../context/ApprovalJobContext";
import { approveUpload, approveAllPending, approveProductGroup, rejectProductGroup, rejectUpload, fetchList, fetchPage } from "../api";
import { groupProducts } from "../utils/variants";
import { logError, logInfo } from "../logger";
import { friendlyActionError } from "../pages/AdminPanel/AdminProductUploadReviewParts";
import { useServerTable } from "./useServerTable";

const PENDING = "/api/admin/product-uploads";

// A group the server sent ({page_id, group_key, base_name, code, items}) as one product entry for the table
// and the detail dialog.
const asProduct = (g) => {
  const rows = g.items.map((r) => ({ ...r, code: g.code }));
  return groupProducts(rows)[0];
};

// Pending submissions of one page (a page of products at a time from the server), page selection, search and the
// approve / reject actions behind the admin product review screen.
export function useProductReview() {
  const { startJob, jobs } = useApprovalJobs();
  const queryClient = useQueryClient();

  const [activeModal, setActiveModal]           = useState(null);
  const [selectedUpload, setSelectedUpload]     = useState(null);
  const [rejectionReason, setRejectionReason]   = useState("");
  const [actionMsg, setActionMsg]               = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);

  // The submissions of the chosen page; search, paging and counts all come from the server.
  const table = useServerTable({
    name: "review-groups",
    fetcher: (params, opts) => fetchList(`${PENDING}/pending-groups`, params, opts),
    defaults: { pageSize: 20, filters: { page_id: "" } },
  });
  const selectedPageId = table.filters.page_id || null;
  const isLoading = table.isLoading;

  // Nothing chosen yet: open the first page that has something to review.
  const firstPending = useQuery({
    queryKey: ["review-first-page"],
    queryFn: ({ signal }) => fetchList(`${PENDING}/pending-pages`, { offset: 0, limit: 1 }, { signal }),
    enabled: !selectedPageId,
  });
  const firstId = firstPending.data?.items?.[0]?.id;
  useEffect(() => {
    if (!selectedPageId && firstId) table.setFilter("page_id", firstId);
  }, [selectedPageId, firstId]); // eslint-disable-line react-hooks/exhaustive-deps

  const nameQ = useQuery({
    queryKey: ["admin-page", selectedPageId], queryFn: () => fetchPage(selectedPageId), enabled: !!selectedPageId, staleTime: 5 * 60_000,
  });
  const selectedPageName = selectedPageId ? (nameQ.data?.page_name?.trim() || nameQ.data?.page_username || "this page") : null;
  const getPageName = (pageId) => (pageId === selectedPageId ? selectedPageName : null) || "this page";

  const groups = table.rows.map(asProduct);
  const totals = table.meta.totals || {};
  const summaryStats = { totalPending: totals.total_pending ?? 0 };
  const hasActiveJob = selectedPageId && !!jobs[selectedPageId];
  const refresh = () => {
    table.refresh();
    queryClient.invalidateQueries({ queryKey: ["review-pages"] });
  };

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handlePageSelect = (pageId) => {
    table.setFilter("page_id", pageId || "");
    setActionMsg({ type: "", text: "" });
  };

  const handleApprove = async (upload) => {
    logInfo("[ADMIN REVIEW] Single approve initiated", { uploadId: upload.id, pageId: upload.page_id });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const rows   = upload._group || [upload];
      const result = rows.length > 1 ? await approveProductGroup(upload.page_id, upload.group_key) : await approveUpload(upload.id, {});
      const jobId  = result.data.job_id;
      logInfo("[ADMIN REVIEW] Approve job started", { uploadId: upload.id, jobId, variants: rows.length });
      startJob(upload.page_id, jobId, 1, getPageName(upload.page_id), {
        total_items: rows.length, processed_items: 0, failed_items: 0, progress_percent: 0, items_progress: [],
        error_message: null, total_products: 1, done_products: 0, failed_products: 0,
      });
      // The server marks the rows "processing" at once, so they leave the pending list on the next read.
      setActionMsg({ type: "success", text: "✅ Approval started — track progress below." });
      setActiveModal(null);
      setSelectedUpload(null);
      refresh();
    } catch (err) {
      logError("[ADMIN REVIEW] Approve failed", { uploadId: upload.id, error: err.message });
      setActionMsg({ type: "error", text: "❌ " + friendlyActionError(err.message) });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReject = async (upload) => {
    const uploadId = upload.id;
    if (!rejectionReason?.trim()) {
      setActionMsg({ type: "error", text: "❌ Rejection reason is required" });
      return;
    }
    logInfo("[ADMIN REVIEW] Reject initiated", { uploadId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const rows = upload._group || [upload];
      if (rows.length > 1) await rejectProductGroup(upload.page_id, upload.group_key, rejectionReason);
      else await rejectUpload(uploadId, { rejection_reason: rejectionReason });
      logInfo("[ADMIN REVIEW] Reject successful", { uploadId, variants: rows.length });
      setRejectionReason("");
      setActiveModal(null);
      setSelectedUpload(null);
      setActionMsg({ type: "success", text: "✗ Rejected. Page owner will be notified." });
      refresh();
    } catch (err) {
      logError("[ADMIN REVIEW] Reject failed", { uploadId, error: err.message });
      setActionMsg({ type: "error", text: "❌ " + friendlyActionError(err.message) });
    } finally {
      setActionInProgress(false);
    }
  };

  // Approves everything of this page that matches the search: the server chooses the rows.
  const handleApproveAll = async () => {
    if (!selectedPageId || table.total === 0) {
      setActionMsg({ type: "error", text: "❌ No products to approve" });
      return;
    }
    const productTotal = table.total;
    logInfo("[ADMIN REVIEW] Bulk approve initiated", { products: productTotal, pageId: selectedPageId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const result = await approveAllPending(selectedPageId, table.q);
      const jobId = result.data.job_id;
      const variants = result.data.approved_count;
      logInfo("[ADMIN REVIEW] Bulk approve job started", { jobId, count: variants });
      startJob(selectedPageId, jobId, productTotal, selectedPageName, {
        total_items: variants, processed_items: 0, failed_items: 0, progress_percent: 0, items_progress: [],
        error_message: null, total_products: productTotal, done_products: 0, failed_products: 0,
      });
      setActionMsg({ type: "success", text: `✅ Approval started for ${productTotal} product${productTotal !== 1 ? "s" : ""} (${variants} variants) — track progress below.` });
      refresh();
    } catch (err) {
      logError("[ADMIN REVIEW] Bulk approve failed to start", { error: err.message });
      setActionMsg({ type: "error", text: `❌ Failed to start: ${friendlyActionError(err.message)}` });
    } finally {
      setActionInProgress(false);
    }
  };

  return {
    table, groups, jobs, queryClient, selectedPageId, selectedPageName, totals, summaryStats, isLoading, hasActiveJob,
    activeModal, setActiveModal, selectedUpload, setSelectedUpload, rejectionReason, setRejectionReason,
    actionMsg, setActionMsg, actionInProgress, setActionInProgress, getPageName,
    handlePageSelect, handleApprove, handleReject, handleApproveAll, startJob,
  };
}
