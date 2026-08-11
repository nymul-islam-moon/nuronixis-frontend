import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchPendingUploads, approveUpload, rejectUpload, bulkApproveUploads, streamAdminJobProgress, pollAdminJobProgress } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";
import { logInfo, logWarn, logError } from "../logger";

const ITEMS_PER_PAGE = 10;

export default function AdminProductUploadReview() {
  useAuthGuard("admin");

  const [selectedPageId, setSelectedPageId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedUpload, setSelectedUpload] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);
  const [bulkApproveJob, setBulkApproveJob] = useState(null);
  const [bulkApproveProgress, setBulkApproveProgress] = useState({});

  // Fetch data
  const { data: pagesData } = useQuery({
    queryKey: ["pages"],
    queryFn: () => fetchPages()
  });

  const { data: uploadsData, isLoading, refetch: refetchUploads } = useQuery({
    queryKey: ["pending-uploads"],
    queryFn: () => fetchPendingUploads(0, 10000)
  });

  const pages = pagesData?.items ?? [];
  const uploads = uploadsData?.data ?? [];

  // Group uploads by page
  const uploadsByPage = uploads.reduce((acc, upload) => {
    if (!acc[upload.page_id]) {
      acc[upload.page_id] = [];
    }
    acc[upload.page_id].push(upload);
    return acc;
  }, {});

  // Get page display name - prefer page_name, fallback to username
  const getPageName = (pageId) => {
    const page = pages.find(p => p.id === pageId);
    if (!page) return "Unknown";
    // Use page_name if it exists, otherwise fallback to username
    return page.page_name && page.page_name.trim() ? page.page_name : (page.page_username || "Unknown");
  };

  // Filter uploads by page
  let filteredUploads = selectedPageId ? (uploadsByPage[selectedPageId] || []) : uploads;

  // Filter by search query (name, category, description)
  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    filteredUploads = filteredUploads.filter(u =>
      (u.product_name || "").toLowerCase().includes(query) ||
      (u.category || "").toLowerCase().includes(query) ||
      (u.description || "").toLowerCase().includes(query)
    );
  }

  // Pagination
  const totalPages = Math.ceil(filteredUploads.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageUploads = filteredUploads.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Calculate summary stats
  const summaryStats = {
    totalTokens: filteredUploads.reduce((s, u) => s + (u.estimated_tokens || 0), 0),
    totalCostBdt: filteredUploads.reduce((s, u) => s + (u.estimated_cost_bdt || 0), 0),
    totalCostUsd: filteredUploads.reduce((s, u) => s + (u.estimated_cost_usd || 0), 0),
  };

  // Setup job status streaming (SSE with fallback to polling) when bulk approve job starts
  useEffect(() => {
    if (!bulkApproveJob) return;

    logInfo("[ADMIN REVIEW] Starting real-time job progress", { jobId: bulkApproveJob });
    console.log("[ADMIN REVIEW] Starting real-time job progress for", bulkApproveJob);
    const stopStreaming = streamAdminJobProgress(
      bulkApproveJob,
      (data) => {
        console.log("[ADMIN REVIEW] Progress update:", {
          processed: data.processed_items,
          failed: data.failed_items,
          total: data.total_items,
          status: data.status,
          percent: data.progress_percent
        });
        setBulkApproveProgress(data);
      },
      (data) => {
        const finalStatus = data.final_status === "completed" || data.status === "completed";
        const resolvedStatus = data.final_status || data.status;
        console.log("[ADMIN REVIEW] Job complete:", resolvedStatus);
        logInfo("[ADMIN REVIEW] Job complete", { finalStatus: resolvedStatus, processed: data.processed_items });
        setBulkApproveProgress(data);
        const enrichedCount = data.processed_items ?? data.total_items ?? 1;
        setActionMsg({
          type: finalStatus ? "success" : "error",
          text: finalStatus
            ? `✅ Approval completed! ${enrichedCount} product${enrichedCount !== 1 ? "s" : ""} enriched.`
            : `❌ Approval failed: ${data.error_message || "Unknown error"}`
        });
        setBulkApproveJob(null);
        setActionInProgress(false);
        setTimeout(() => {
          setActiveModal(null);
          refetchUploads();
        }, 2000);
      },
      (error) => {
        console.error("[ADMIN REVIEW] Progress error:", error);
        logError("[ADMIN REVIEW] Progress error", { error: String(error) });
        setActionMsg({ type: "error", text: `❌ Error: ${error}` });
        setBulkApproveJob(null);
        setActionInProgress(false);
      }
    );

    return () => {
      console.log("[ADMIN REVIEW] Stopping real-time progress");
      stopStreaming();
    };
  }, [bulkApproveJob, refetchUploads]);

  // Handlers
  const handleApprove = async (uploadId) => {
    logInfo("[ADMIN REVIEW] Approve action initiated", { uploadId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const result = await approveUpload(uploadId, {});
      const jobId = result.data.job_id;
      logInfo("[ADMIN REVIEW] Approve job started", { uploadId, jobId });
      setActiveModal("bulkApproveProgress");

      // Initialize progress
      setBulkApproveProgress({
        total_items: 1,
        processed_items: 0,
        failed_items: 0,
        progress_percent: 0,
        items_progress: [],
        status: "processing"
      });

      setBulkApproveJob(jobId);
      setActionMsg({ type: "info", text: "⏳ Enriching product..." });
    } catch (err) {
      logError("[ADMIN REVIEW] Approve failed", { uploadId, error: err.message });
      setActionMsg({ type: "error", text: "❌ Error: " + err.message });
      setActionInProgress(false);
    }
  };

  const handleReject = async (uploadId) => {
    if (!rejectionReason?.trim()) {
      setActionMsg({ type: "error", text: "❌ Rejection reason is required" });
      return;
    }
    logInfo("[ADMIN REVIEW] Reject action initiated", { uploadId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      await rejectUpload(uploadId, { rejection_reason: rejectionReason });
      logInfo("[ADMIN REVIEW] Reject successful", { uploadId });
      setActionMsg({ type: "success", text: "✗ Rejected. Page owner will be notified." });
      setRejectionReason("");
      await refetchUploads();
      setTimeout(() => {
        setActiveModal(null);
        setSelectedUpload(null);
        setActionMsg({ type: "", text: "" });
      }, 1500);
    } catch (err) {
      logError("[ADMIN REVIEW] Reject failed", { uploadId, error: err.message });
      setActionMsg({ type: "error", text: "❌ Error: " + err.message });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleApproveAll = async () => {
    if (filteredUploads.length === 0) {
      setActionMsg({ type: "error", text: "❌ No products to approve" });
      return;
    }

    logInfo("[ADMIN REVIEW] Bulk approve initiated", { count: filteredUploads.length });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    setActiveModal("bulkApproveProgress");

    // Initialize progress with total items count
    setBulkApproveProgress({
      total_items: filteredUploads.length,
      processed_items: 0,
      failed_items: 0,
      progress_percent: 0,
      items_progress: [],
      status: "processing"
    });

    try {
      const uploadIds = filteredUploads.map(u => u.id);
      const result = await bulkApproveUploads(uploadIds);
      logInfo("[ADMIN REVIEW] Bulk approve job started", { jobId: result.data.job_id, count: uploadIds.length });
      setBulkApproveJob(result.data.job_id);
      setActionMsg({ type: "info", text: "📝 Starting bulk approval with intelligent batching..." });
    } catch (err) {
      logError("[ADMIN REVIEW] Bulk approve failed to start", { error: err.message });
      setActionMsg({ type: "error", text: `❌ Failed to start bulk approval: ${err.message}` });
      setActionInProgress(false);
      setActiveModal(null);
      setTimeout(() => setActionMsg({ type: "", text: "" }), 3000);
    }
  };

  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
    setSelectedUploads(new Set());
  };

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Product Review</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Review and approve submissions for enrichment and publishing.</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Total Pending</p>
            <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
              {isLoading ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" /> : filteredUploads.length}
            </p>
            <span className="mt-2 inline-block w-1.5 h-1.5 rounded-full bg-amber-400" />
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Total Tokens</p>
            <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
              {isLoading ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" /> : summaryStats.totalTokens.toLocaleString()}
            </p>
            <span className="mt-2 inline-block w-1.5 h-1.5 rounded-full bg-blue-500" />
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Est. Total Cost</p>
            <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
              {isLoading ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" /> : `$${summaryStats.totalCostUsd.toFixed(3)}`}
            </p>
            <span className="mt-2 inline-block w-1.5 h-1.5 rounded-full bg-green-500" />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Table header: filters + search */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Submissions
              {!isLoading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {filteredUploads.length} {filteredUploads.length === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            <div className="flex gap-2 w-full sm:w-auto flex-wrap">
              {/* Page Filter */}
              <select
                value={selectedPageId || "all"}
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedPageId(value === "all" ? null : value);
                  setCurrentPage(1);
                  setSearchQuery("");
                }}
                className="px-3 py-2 text-xs border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="all">All Pages ({uploads.length})</option>
                {pages.map((page) => {
                  const count = uploadsByPage[page.id]?.length || 0;
                  return count > 0 ? (
                    <option key={page.id} value={page.id}>
                      {page.page_name || page.page_username} ({count})
                    </option>
                  ) : null;
                })}
              </select>

              {/* Search */}
              <div className="relative flex-1 min-w-48">
                <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search product name, category…"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 pl-10 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-300 focus:ring-[3px] focus:ring-blue-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-blue-800"
                />
              </div>

              {/* Approve All Button */}
              {filteredUploads.length > 0 && (
                <button
                  onClick={handleApproveAll}
                  disabled={actionInProgress}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 h-11 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition-colors whitespace-nowrap shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Approve All ({filteredUploads.length})
                </button>
              )}
            </div>
          </div>

          {/* Status Message */}
          {actionMsg.text && (
            <div
              className={`mx-5 my-4 px-4 py-3 rounded-lg text-xs ${
                actionMsg.type === "success"
                  ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                  : actionMsg.type === "error"
                  ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                  : "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
              }`}
            >
              {actionMsg.text}
            </div>
          )}

          <div className="max-w-full overflow-x-auto">
            {isLoading ? (
              <div className="text-center py-12 text-gray-500">Loading products...</div>
            ) : pageUploads.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                {searchQuery ? "No products match your search" : "No pending submissions"}
              </div>
            ) : (
              <table className="min-w-full">
                {/* Header */}
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    {["Page", "Product", "Category", "Price", "Tokens", "Cost USD", "Cost BDT", "Actions"].map((h) => (
                      <th key={h} className="px-5 py-3 sm:px-6 text-left">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                      </th>
                    ))}
                  </tr>
                </thead>

                  {/* Body */}
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {pageUploads.map((upload) => {
                      const totalTokens = (upload.tokens_input || 0) + (upload.tokens_output || 0);
                      return (
                        <tr key={upload.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                          {/* Page */}
                          <td className="px-5 py-4 sm:px-6">
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90">{getPageName(upload.page_id)}</p>
                          </td>
                          {/* Product */}
                          <td className="px-5 py-4 sm:px-6">
                            <div>
                              <p className="text-sm font-medium text-gray-800 dark:text-white/90">{upload.product_name}</p>
                              {!upload.is_valid && (
                                <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">❌ Invalid</p>
                              )}
                            </div>
                          </td>
                          {/* Category */}
                          <td className="px-5 py-4 sm:px-6">
                            <span className="text-sm text-gray-600 dark:text-gray-300">{upload.category || "—"}</span>
                          </td>
                          {/* Price */}
                          <td className="px-5 py-4 sm:px-6">
                            <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                              {upload.price ? `৳${Math.round(upload.price)}` : "—"}
                            </span>
                          </td>
                          {/* Tokens */}
                          <td className="px-5 py-4 sm:px-6">
                            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                              {totalTokens || upload.estimated_tokens || 0}
                              {totalTokens === 0 && upload.estimated_tokens ? (
                                <span className="text-xs text-blue-500 dark:text-blue-400 ml-1">est.</span>
                              ) : null}
                            </span>
                          </td>
                          {/* Cost USD */}
                          <td className="px-5 py-4 sm:px-6">
                            <span className="text-sm font-medium text-green-600 dark:text-green-400">
                              ${((upload.cost_usd || 0) || (upload.estimated_cost_usd || 0)).toFixed(6)}
                              {!upload.cost_usd && upload.estimated_cost_usd ? (
                                <span className="text-xs text-green-500 dark:text-green-400 ml-1">est.</span>
                              ) : null}
                            </span>
                          </td>
                          {/* Cost BDT */}
                          <td className="px-5 py-4 sm:px-6">
                            <span className="text-sm font-medium text-green-600 dark:text-green-400">
                              ৳{((upload.cost_bdt || 0) || (upload.estimated_cost_bdt || 0)).toFixed(2)}
                              {!upload.cost_bdt && upload.estimated_cost_bdt ? (
                                <span className="text-xs text-green-500 dark:text-green-400 ml-1">est.</span>
                              ) : null}
                            </span>
                          </td>
                          {/* Actions */}
                          <td className="px-5 py-4 sm:px-6">
                            <button
                              onClick={() => {
                                setSelectedUpload(upload);
                                setActiveModal("detail");
                              }}
                              className="px-3 py-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-medium transition-colors"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {startIndex + 1}-{Math.min(startIndex + ITEMS_PER_PAGE, filteredUploads.length)} of {filteredUploads.length}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 transition-colors"
                >
                  ← Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      currentPage === page
                        ? "bg-blue-600 text-white"
                        : "border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 transition-colors"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Detail Modal - Compact */}
        {activeModal === "detail" && selectedUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-sm w-full max-h-[85vh] overflow-y-auto mx-4 p-4 space-y-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">{selectedUpload.product_name}</h2>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {selectedUpload.category && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-2 rounded">
                    <p className="text-gray-600 dark:text-gray-400">Category</p>
                    <p className="font-medium text-gray-900 dark:text-white truncate">{selectedUpload.category}</p>
                  </div>
                )}
                {selectedUpload.price && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-2 rounded">
                    <p className="text-gray-600 dark:text-gray-400">Price</p>
                    <p className="font-medium text-gray-900 dark:text-white">৳{selectedUpload.price}</p>
                  </div>
                )}
              </div>

              {/* Validation - Compact */}
              {!selectedUpload.is_valid && (
                <div className="p-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-xs">
                  <p className="text-red-700 dark:text-red-400 font-medium">❌ Errors:</p>
                  <div className="space-y-0.5 mt-1">
                    {selectedUpload.validation_errors?.map((err, i) => (
                      <p key={i} className="text-red-600 dark:text-red-400">• {err.field}</p>
                    ))}
                  </div>
                </div>
              )}
              {selectedUpload.is_valid && (
                <div className="p-2 rounded-lg bg-green-50 dark:bg-green-500/10 text-xs">
                  <p className="text-green-700 dark:text-green-400">✅ Valid</p>
                </div>
              )}

              {/* Cost & Tokens - Compact */}
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-xs space-y-1">
                {(() => {
                  const actualTokens = (selectedUpload.tokens_input || 0) + (selectedUpload.tokens_output || 0);
                  const displayTokens = actualTokens || selectedUpload.estimated_tokens;
                  const displayCostUsd = selectedUpload.cost_usd || selectedUpload.estimated_cost_usd;
                  const displayCostBdt = selectedUpload.cost_bdt || selectedUpload.estimated_cost_bdt;
                  const isEstimate = !actualTokens && selectedUpload.estimated_tokens;

                  return (
                    <>
                      <p className="text-blue-900 dark:text-blue-100">
                        🔢 {displayTokens || 0} tokens {isEstimate && "(est.)"} • 💵 ${(displayCostUsd || 0).toFixed(4)} • 💱 ৳{(displayCostBdt || 0).toFixed(0)}
                      </p>
                    </>
                  );
                })()}
              </div>

              {actionMsg.text && (
                <div className={`p-2 rounded text-xs ${actionMsg.type === "error" ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400" : "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"}`}>
                  {actionMsg.text}
                </div>
              )}

              {/* Reject Section - Compact */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 block mb-1">Reject reason (optional)</label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows="3"
                  placeholder="Provide reason for rejection..."
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-3 focus:ring-red-500/10 focus:border-red-300 dark:focus:border-red-800"
                />
              </div>

              {/* Actions - Compact */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => handleApprove(selectedUpload.id)}
                  disabled={actionInProgress}
                  className="flex-1 h-10 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium text-sm transition shadow-sm"
                >
                  ✅ Approve
                </button>
                <button
                  onClick={() => handleReject(selectedUpload.id)}
                  disabled={actionInProgress || !rejectionReason.trim()}
                  className="flex-1 h-10 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium text-sm transition shadow-sm"
                >
                  ❌ Reject
                </button>
                <button
                  onClick={() => {
                    setActiveModal(null);
                    setSelectedUpload(null);
                    setRejectionReason("");
                    setActionMsg({ type: "", text: "" });
                  }}
                  className="flex-1 px-2 py-1.5 border border-gray-300 dark:border-gray-700 rounded text-gray-700 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Approve Progress Modal */}
        {activeModal === "bulkApproveProgress" && bulkApproveJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-sm w-full mx-4 p-8 text-center space-y-4">
              {bulkApproveProgress.status === "completed" ? (
                <>
                  <div className="text-5xl mb-2">✅</div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Done!</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Product is now live</p>
                  <button
                    onClick={() => {
                      setActiveModal(null);
                      setBulkApproveJob(null);
                      setBulkApproveProgress({});
                    }}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm mt-4"
                  >
                    Close
                  </button>
                </>
              ) : bulkApproveProgress.status === "failed" ? (
                <>
                  <div className="text-5xl mb-2">❌</div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Failed</h2>
                  <p className="text-sm text-red-600 dark:text-red-400">{bulkApproveProgress.error_message || "Something went wrong"}</p>
                  <button
                    onClick={() => {
                      setActiveModal(null);
                      setBulkApproveJob(null);
                      setBulkApproveProgress({});
                    }}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm mt-4"
                  >
                    Close
                  </button>
                </>
              ) : (
                <>
                  <div className="flex justify-center mb-4">
                    <div className="inline-flex items-center justify-center w-12 h-12 border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin" />
                  </div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Processing...</h2>

                  {bulkApproveProgress.total_items && (
                    <div className="space-y-2 mt-4">
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${bulkApproveProgress.progress_percent || 0}%`
                          }}
                        />
                      </div>
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        {bulkApproveProgress.processed_items || 0}/{bulkApproveProgress.total_items} products processed
                      </p>
                    </div>
                  )}

                  {bulkApproveProgress.items_progress && bulkApproveProgress.items_progress.length > 0 && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      {bulkApproveProgress.items_progress[0]?.message}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
