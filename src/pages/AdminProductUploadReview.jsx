import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import ApprovalProgressBar from "../components/ApprovalProgressBar";
import { useApprovalJobs } from "../context/ApprovalJobContext";
import {
  approveUpload,
  bulkApproveUploads,
  fetchPages,
  fetchPendingUploads,
  rejectUpload,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";
import { logError, logInfo } from "../logger";

const ITEMS_PER_PAGE = 10;

export default function AdminProductUploadReview() {
  useAuthGuard("admin");

  const { startJob, jobs } = useApprovalJobs();

  const [selectedPageId, setSelectedPageId]     = useState(null);
  const [searchQuery, setSearchQuery]           = useState("");
  const [currentPage, setCurrentPage]           = useState(1);
  const [activeModal, setActiveModal]           = useState(null);
  const [selectedUpload, setSelectedUpload]     = useState(null);
  const [rejectionReason, setRejectionReason]   = useState("");
  const [actionMsg, setActionMsg]               = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);

  const { data: pagesData } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: uploadsData, isLoading, refetch: refetchUploads } = useQuery({
    queryKey: ["pending-uploads"],
    queryFn: () => fetchPendingUploads(0, 10000),
  });

  const pages   = pagesData?.items ?? [];
  const uploads = uploadsData?.data ?? [];

  const uploadsByPage = uploads.reduce((acc, u) => {
    if (!acc[u.page_id]) acc[u.page_id] = [];
    acc[u.page_id].push(u);
    return acc;
  }, {});

  const getPageName = (pageId) => {
    const p = pages.find((p) => p.id === pageId);
    if (!p) return "Unknown";
    return p.page_name?.trim() || p.page_username || "Unknown";
  };

  let filteredUploads = selectedPageId ? (uploadsByPage[selectedPageId] || []) : uploads;
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filteredUploads = filteredUploads.filter(
      (u) =>
        (u.product_name || "").toLowerCase().includes(q) ||
        (u.category     || "").toLowerCase().includes(q) ||
        (u.description  || "").toLowerCase().includes(q),
    );
  }

  const totalPages  = Math.ceil(filteredUploads.length / ITEMS_PER_PAGE);
  const startIndex  = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageUploads = filteredUploads.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const summaryStats = {
    totalTokens:  filteredUploads.reduce((s, u) => s + (u.estimated_tokens || 0), 0),
    totalCostBdt: filteredUploads.reduce((s, u) => s + (u.estimated_cost_bdt || 0), 0),
    totalCostUsd: filteredUploads.reduce((s, u) => s + (u.estimated_cost_usd || 0), 0),
  };

  // Determine which pageIds currently have an active progress bar
  const activeJobPageIds = Object.keys(jobs);
  // If a page is selected, show only that page's bar; otherwise show all active bars
  const visibleBarPageIds = selectedPageId
    ? (jobs[selectedPageId] ? [selectedPageId] : [])
    : activeJobPageIds;

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleApprove = async (upload) => {
    logInfo("[ADMIN REVIEW] Single approve initiated", { uploadId: upload.id, pageId: upload.page_id });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const result = await approveUpload(upload.id, {});
      const jobId  = result.data.job_id;
      logInfo("[ADMIN REVIEW] Approve job started", { uploadId: upload.id, jobId });
      startJob(upload.page_id, jobId, 1, getPageName(upload.page_id));
      setActionMsg({ type: "success", text: "✅ Approval started — track progress below." });
      setActiveModal(null);
      setSelectedUpload(null);
      // Scroll to show the bar if the page filter is not set to this page
      if (!selectedPageId) {
        setSelectedPageId(upload.page_id);
      }
      setTimeout(() => refetchUploads(), 3000);
    } catch (err) {
      logError("[ADMIN REVIEW] Approve failed", { uploadId: upload.id, error: err.message });
      setActionMsg({ type: "error", text: "❌ Error: " + err.message });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReject = async (uploadId) => {
    if (!rejectionReason?.trim()) {
      setActionMsg({ type: "error", text: "❌ Rejection reason is required" });
      return;
    }
    logInfo("[ADMIN REVIEW] Reject initiated", { uploadId });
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
    logInfo("[ADMIN REVIEW] Bulk approve initiated", { count: filteredUploads.length, pageId: selectedPageId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const uploadIds = filteredUploads.map((u) => u.id);
      const result    = await bulkApproveUploads(uploadIds);
      const jobId     = result.data.job_id;
      // page_id key: use selectedPageId when filtering, else use first upload's page
      const jobPageId = selectedPageId || filteredUploads[0]?.page_id || "all";
      const pName     = selectedPageId ? getPageName(selectedPageId) : "All pages";
      logInfo("[ADMIN REVIEW] Bulk approve job started", { jobId, jobPageId, count: uploadIds.length });
      startJob(jobPageId, jobId, uploadIds.length, pName);
      setActionMsg({ type: "success", text: `✅ Approval started for ${uploadIds.length} products — track progress below.` });
      setTimeout(() => refetchUploads(), 3000);
    } catch (err) {
      logError("[ADMIN REVIEW] Bulk approve failed to start", { error: err.message });
      setActionMsg({ type: "error", text: `❌ Failed to start: ${err.message}` });
    } finally {
      setActionInProgress(false);
    }
  };

  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
  };

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Product Review</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Review and approve submissions for enrichment and publishing.
            </p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Total Pending",  value: isLoading ? null : filteredUploads.length, dot: "bg-amber-400" },
            { label: "Total Tokens",   value: isLoading ? null : summaryStats.totalTokens.toLocaleString(), dot: "bg-blue-500" },
            { label: "Est. Total Cost",value: isLoading ? null : `$${summaryStats.totalCostUsd.toFixed(3)}`, dot: "bg-green-500" },
          ].map(({ label, value, dot }) => (
            <div key={label} className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
              <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
                {value === null
                  ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
                  : value}
              </p>
              <span className={`mt-2 inline-block w-1.5 h-1.5 rounded-full ${dot}`} />
            </div>
          ))}
        </div>

        {/* Table card */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">

          {/* Table toolbar */}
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
              <select
                value={selectedPageId || "all"}
                onChange={(e) => {
                  setSelectedPageId(e.target.value === "all" ? null : e.target.value);
                  setCurrentPage(1);
                  setSearchQuery("");
                }}
                className="px-3 py-2 text-xs border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="all">All Pages ({uploads.length})</option>
                {pages.map((page) => {
                  const count = uploadsByPage[page.id]?.length || 0;
                  const hasJob = !!jobs[page.id];
                  return count > 0 || hasJob ? (
                    <option key={page.id} value={page.id}>
                      {page.page_name || page.page_username} ({count}){hasJob ? " ⏳" : ""}
                    </option>
                  ) : null;
                })}
              </select>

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
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 pl-10 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-300 focus:ring-[3px] focus:ring-blue-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-blue-800"
                />
              </div>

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

          {/* Inline feedback message */}
          {actionMsg.text && (
            <div className={`mx-5 mt-4 px-4 py-3 rounded-lg text-xs ${
              actionMsg.type === "success"
                ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                : actionMsg.type === "error"
                ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                : "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
            }`}>
              {actionMsg.text}
            </div>
          )}

          {/* Progress bars — one per page with an active job */}
          {visibleBarPageIds.map((pid) => (
            <ApprovalProgressBar key={pid} pageId={pid} pageName={getPageName(pid)} />
          ))}

          {/* Table */}
          <div className="max-w-full overflow-x-auto">
            {isLoading ? (
              <div className="text-center py-12 text-gray-500">Loading products...</div>
            ) : pageUploads.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                {searchQuery ? "No products match your search" : "No pending submissions"}
              </div>
            ) : (
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    {["Page", "Product", "Category", "Price", "Tokens", "Cost USD", "Cost BDT", "Actions"].map((h) => (
                      <th key={h} className="px-5 py-3 sm:px-6 text-left">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {pageUploads.map((upload) => {
                    const totalTokens = (upload.tokens_input || 0) + (upload.tokens_output || 0);
                    return (
                      <tr key={upload.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="px-5 py-4 sm:px-6">
                          <p className="text-sm font-medium text-gray-800 dark:text-white/90">{getPageName(upload.page_id)}</p>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <div>
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90">{upload.product_name}</p>
                            {!upload.is_valid && (
                              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">❌ Invalid</p>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm text-gray-600 dark:text-gray-300">{upload.category || "—"}</span>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                            {upload.price ? `৳${Math.round(upload.price)}` : "—"}
                          </span>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                            {totalTokens || upload.estimated_tokens || 0}
                            {totalTokens === 0 && upload.estimated_tokens
                              ? <span className="text-xs ml-1">est.</span>
                              : null}
                          </span>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-green-600 dark:text-green-400">
                            ${((upload.cost_usd || 0) || (upload.estimated_cost_usd || 0)).toFixed(6)}
                            {!upload.cost_usd && upload.estimated_cost_usd
                              ? <span className="text-xs ml-1">est.</span>
                              : null}
                          </span>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-green-600 dark:text-green-400">
                            ৳{((upload.cost_bdt || 0) || (upload.estimated_cost_bdt || 0)).toFixed(2)}
                            {!upload.cost_bdt && upload.estimated_cost_bdt
                              ? <span className="text-xs ml-1">est.</span>
                              : null}
                          </span>
                        </td>
                        <td className="px-5 py-4 sm:px-6">
                          <button
                            onClick={() => { setSelectedUpload(upload); setActiveModal("detail"); }}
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
            <div className="px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, filteredUploads.length)} of {filteredUploads.length}
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 transition-colors"
                >
                  ← Prev
                </button>

                {(() => {
                  const delta = 2;
                  const pages = [];
                  const range = [];
                  for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
                    range.push(i);
                  }
                  pages.push(1);
                  if (range[0] > 2) pages.push("…");
                  pages.push(...range);
                  if (range[range.length - 1] < totalPages - 1) pages.push("…");
                  if (totalPages > 1) pages.push(totalPages);

                  return pages.map((p, idx) =>
                    p === "…" ? (
                      <span key={`ellipsis-${idx}`} className="px-2 py-1.5 text-sm text-gray-400 dark:text-gray-500 select-none">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => handlePageChange(p)}
                        className={`min-w-[2rem] px-3 py-1.5 rounded-lg text-sm transition-colors ${
                          currentPage === p
                            ? "bg-blue-600 text-white"
                            : "border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  );
                })()}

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

        {/* Detail modal (approve single / reject) */}
        {activeModal === "detail" && selectedUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-sm w-full max-h-[85vh] overflow-y-auto mx-4 p-4 space-y-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">{selectedUpload.product_name}</h2>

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

              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-xs space-y-1">
                {(() => {
                  const actualTokens   = (selectedUpload.tokens_input || 0) + (selectedUpload.tokens_output || 0);
                  const displayTokens  = actualTokens || selectedUpload.estimated_tokens;
                  const displayCostUsd = selectedUpload.cost_usd || selectedUpload.estimated_cost_usd;
                  const displayCostBdt = selectedUpload.cost_bdt || selectedUpload.estimated_cost_bdt;
                  const isEstimate     = !actualTokens && selectedUpload.estimated_tokens;
                  return (
                    <p className="text-blue-900 dark:text-blue-100">
                      🔢 {displayTokens || 0} tokens {isEstimate && "(est.)"} • 💵 ${(displayCostUsd || 0).toFixed(4)} • 💱 ৳{(displayCostBdt || 0).toFixed(0)}
                    </p>
                  );
                })()}
              </div>

              {actionMsg.text && (
                <div className={`p-2 rounded text-xs ${
                  actionMsg.type === "error"
                    ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                    : "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                }`}>
                  {actionMsg.text}
                </div>
              )}

              <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 block mb-1">
                  Reject reason (required to reject)
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows="3"
                  placeholder="Provide reason for rejection..."
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-3 focus:ring-red-500/10 focus:border-red-300 dark:focus:border-red-800"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => handleApprove(selectedUpload)}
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
      </div>
    </Layout>
  );
}
