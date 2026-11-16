import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApprovalJobs } from "../context/ApprovalJobContext";
import { approveUpload, bulkApproveUploads, fetchPages, fetchPendingGroups, approveProductGroup, rejectProductGroup, rejectUpload } from "../api";
import { groupProducts } from "../utils/variants";
import { useAuthGuard } from "./useAuthGuard";
import { logError, logInfo } from "../logger";
import { ITEMS_PER_PAGE, friendlyActionError } from "../pages/AdminPanel/AdminProductUploadReviewParts";

// Pending uploads, page selection, search and the approve / reject actions behind the admin product review screen.
export function useProductReview() {
  const { startJob, jobs } = useApprovalJobs();
  const queryClient = useQueryClient();

  // Tracks IDs that the admin has approved this session. Survives React Query
  // refetches — even after a tab-focus refetch brings back stale server data,
  // the approved items stay filtered out of the displayed list.
  const approvedIdsRef = useRef(new Set());

  const dropFromPendingCache = (uploadIds) => {
    uploadIds.forEach((id) => approvedIdsRef.current.add(id));
    queryClient.setQueryData(["pending-uploads"], (old) => {
      if (!old?.data) return old;
      return { ...old, data: old.data.filter((u) => !approvedIdsRef.current.has(u.id)) };
    });
  };

  const [selectedPageId, setSelectedPageId]     = useState(null);
  const [searchQuery, setSearchQuery]           = useState("");
  const [currentPage, setCurrentPage]           = useState(1);
  const [activeModal, setActiveModal]           = useState(null);
  const [selectedUpload, setSelectedUpload]     = useState(null);
  const [rejectionReason, setRejectionReason]   = useState("");
  const [actionMsg, setActionMsg]               = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);

  const { data: pagesData } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: uploadsData, isLoading, refetch: refetchUploads, error: uploadsError } = useQuery({
    queryKey: ["pending-uploads"],
    queryFn: fetchPendingGroups,
  });
  useAuthGuard(uploadsError);

  const pages   = pagesData?.items ?? [];
  const uploads = (uploadsData?.data ?? []).filter((u) => !approvedIdsRef.current.has(u.id));

  const uploadsByPage = uploads.reduce((acc, u) => {
    if (!acc[u.page_id]) acc[u.page_id] = [];
    acc[u.page_id].push(u);
    return acc;
  }, {});

  // Auto-select first page with pending uploads on initial load
  useEffect(() => {
    if (!selectedPageId && uploads.length > 0) {
      const firstPageId = Object.keys(uploadsByPage)[0];
      if (firstPageId) setSelectedPageId(firstPageId);
    }
  }, [uploads.length]);

  const getPageName = (pageId) => {
    const p = pages.find((p) => p.id === pageId);
    if (!p) return "Unknown";
    return p.page_name?.trim() || p.page_username || "Unknown";
  };

  const pageUploadsRaw = selectedPageId ? (uploadsByPage[selectedPageId] || []) : [];

  let filteredUploads = pageUploadsRaw;
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filteredUploads = filteredUploads.filter(
      (u) =>
        (u.product_name || "").toLowerCase().includes(q) ||
        (u.category     || "").toLowerCase().includes(q) ||
        (u.description  || "").toLowerCase().includes(q),
    );
  }

  // One entry per product: the variants of a product are reviewed together.
  const filteredGroups = groupProducts(filteredUploads);
  const pageGroups = filteredGroups.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const rawGroupCount = groupProducts(pageUploadsRaw).length;

  const summaryStats = {
    totalPending: rawGroupCount,
  };

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handlePageSelect = (pageId) => {
    setSelectedPageId(pageId);
    setCurrentPage(1);
    setSearchQuery("");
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
      // Optimistically drop the rows — enrichment takes time so an early
      // refetch would bring them back (still 'submitted' in DB). Trust the
      // drop; they stay gone and the job bar tracks progress.
      dropFromPendingCache(rows.map((r) => r.id));
      setActionMsg({ type: "success", text: "✅ Approval started — track progress below." });
      setActiveModal(null);
      setSelectedUpload(null);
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
      dropFromPendingCache(rows.map((r) => r.id));
      setRejectionReason("");
      setActiveModal(null);
      setSelectedUpload(null);
      setActionMsg({ type: "success", text: "✗ Rejected. Page owner will be notified." });
      await refetchUploads();
    } catch (err) {
      logError("[ADMIN REVIEW] Reject failed", { uploadId, error: err.message });
      setActionMsg({ type: "error", text: "❌ " + friendlyActionError(err.message) });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleApproveAll = async () => {
    if (filteredUploads.length === 0) {
      setActionMsg({ type: "error", text: "❌ No products to approve" });
      return;
    }
    logInfo("[ADMIN REVIEW] Bulk approve initiated", { count: filteredUploads.length, pageId: selectedPageId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const uploadIds = filteredUploads.map((u) => u.id);
      const result    = await bulkApproveUploads(uploadIds);
      const jobId     = result.data.job_id;
      const pName     = selectedPageId ? getPageName(selectedPageId) : "All pages";
      logInfo("[ADMIN REVIEW] Bulk approve job started", { jobId, count: uploadIds.length });
      const productTotal = groupProducts(filteredUploads).length;
      startJob(selectedPageId, jobId, productTotal, pName, {
        total_items: uploadIds.length, processed_items: 0, failed_items: 0, progress_percent: 0, items_progress: [],
        error_message: null, total_products: productTotal, done_products: 0, failed_products: 0,
      });
      // Optimistically drop the whole batch — same reason as single approve:
      // enrichment outlasts any early refetch window, so we trust the drop.
      dropFromPendingCache(uploadIds);
      setActionMsg({ type: "success", text: `✅ Approval started for ${productTotal} product${productTotal !== 1 ? "s" : ""} (${uploadIds.length} variants) — track progress below.` });
    } catch (err) {
      logError("[ADMIN REVIEW] Bulk approve failed to start", { error: err.message });
      setActionMsg({ type: "error", text: `❌ Failed to start: ${friendlyActionError(err.message)}` });
    } finally {
      setActionInProgress(false);
    }
  };

  const selectedPageName = selectedPageId ? getPageName(selectedPageId) : null;
  const hasActiveJob = selectedPageId && !!jobs[selectedPageId];

  return {
    filteredUploads, startJob, jobs, queryClient, approvedIdsRef, dropFromPendingCache, selectedPageId, setSelectedPageId, searchQuery, setSearchQuery, currentPage, setCurrentPage, activeModal, setActiveModal, selectedUpload, setSelectedUpload, rejectionReason, setRejectionReason, actionMsg, setActionMsg, actionInProgress, setActionInProgress, pagesData, uploadsData, isLoading, refetchUploads, uploadsError, pages, uploads, uploadsByPage, getPageName, pageUploadsRaw, filteredGroups, pageGroups, rawGroupCount, summaryStats, handlePageSelect, handleApprove, handleReject, handleApproveAll, selectedPageName, hasActiveJob,
  };
}
