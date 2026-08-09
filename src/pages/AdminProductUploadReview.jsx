import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchPendingUploads, approveUpload, rejectUpload, bulkApproveUploads, streamAdminJobProgress } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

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

  // Setup SSE subscription when bulk approve job starts
  useEffect(() => {
    if (!bulkApproveJob) return;

    const eventSource = streamAdminJobProgress(
      bulkApproveJob,
      (data) => {
        setBulkApproveProgress(data);
      },
      (data) => {
        setBulkApproveProgress(data);
        setActionMsg({
          type: data.status === "completed" ? "success" : "error",
          text: data.status === "completed"
            ? `✅ Bulk approval completed! ${data.processed_items} products enriched.`
            : `❌ Bulk approval failed: ${data.error_message || "Unknown error"}`
        });
        setBulkApproveJob(null);
        setActionInProgress(false);
        setTimeout(() => {
          setActiveModal(null);
          refetchUploads();
        }, 2000);
      },
      (error) => {
        setActionMsg({ type: "error", text: `❌ Connection error: ${error}` });
        setBulkApproveJob(null);
        setActionInProgress(false);
      }
    );

    return () => eventSource.close();
  }, [bulkApproveJob, refetchUploads]);

  // Handlers
  const handleApprove = async (uploadId) => {
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      await approveUpload(uploadId, {});
      setActionMsg({ type: "success", text: "✅ Approved! Product is being enriched..." });
      await refetchUploads();
      setTimeout(() => {
        setActiveModal(null);
        setSelectedUpload(null);
        setActionMsg({ type: "", text: "" });
      }, 1500);
    } catch (err) {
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
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      await rejectUpload(uploadId, { rejection_reason: rejectionReason });
      setActionMsg({ type: "success", text: "✗ Rejected. Page owner will be notified." });
      setRejectionReason("");
      await refetchUploads();
      setTimeout(() => {
        setActiveModal(null);
        setSelectedUpload(null);
        setActionMsg({ type: "", text: "" });
      }, 1500);
    } catch (err) {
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

    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    setActiveModal("bulkApproveProgress");

    try {
      const uploadIds = filteredUploads.map(u => u.id);
      const result = await bulkApproveUploads(uploadIds);
      setBulkApproveJob(result.data.job_id);
      setActionMsg({ type: "info", text: "📝 Starting bulk approval with intelligent batching..." });
    } catch (err) {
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
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Minimal Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Product Review</h1>
          {filteredUploads.length > 0 && (
            <span className="text-xs text-gray-600 dark:text-gray-400">
              {filteredUploads.length} pending • 🔢 {summaryStats.totalTokens.toLocaleString()} tokens • 💵 ${summaryStats.totalCostUsd.toFixed(3)}
            </span>
          )}
        </div>

        {/* Compact Filters */}
        <div className="flex gap-2 items-end flex-wrap">
          {/* Page Filter - Compact */}
          <div className="flex-1 min-w-48">
            <select
              value={selectedPageId || "all"}
              onChange={(e) => {
                const value = e.target.value;
                setSelectedPageId(value === "all" ? null : value);
                setCurrentPage(1);
                setSearchQuery("");
              }}
              className="w-full px-2 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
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
          </div>

          {/* Search - Compact */}
          <div className="flex-1 min-w-48">
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
            />
          </div>

          {/* Approve All Button - Compact */}
          {filteredUploads.length > 0 && (
            <button
              onClick={handleApproveAll}
              disabled={actionInProgress}
              className="px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded hover:bg-green-700 disabled:opacity-50 transition whitespace-nowrap"
            >
              ✅ Approve All ({filteredUploads.length})
            </button>
          )}
        </div>

        {/* Status Message - Compact */}
        {actionMsg.text && (
          <div
            className={`p-2 rounded text-xs ${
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

        {/* Table */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading products...</div>
        ) : pageUploads.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {searchQuery ? "No products match your search" : "No pending submissions"}
          </div>
        ) : (
          <>
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  {/* Header */}
                  <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Page</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Product Name</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Category</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Price</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Tokens</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Cost USD</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Cost BDT</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>

                  {/* Body */}
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {pageUploads.map((upload) => {
                      const totalTokens = (upload.tokens_input || 0) + (upload.tokens_output || 0);
                      return (
                        <tr
                          key={upload.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition"
                        >
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium">
                            {getPageName(upload.page_id)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                            {upload.product_name}
                            {!upload.is_valid && (
                              <div className="text-xs text-red-600 dark:text-red-400 mt-1">❌ Invalid</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {upload.category || "—"}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                            ৳{upload.price ? Math.round(upload.price) : "—"}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-blue-600 dark:text-blue-400">
                            🔢 {totalTokens || upload.estimated_tokens || 0}
                            {totalTokens === 0 && upload.estimated_tokens ? (
                              <span className="text-xs text-blue-500 dark:text-blue-400 ml-1">est.</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-green-600 dark:text-green-400">
                            💵 ${((upload.cost_usd || 0) || (upload.estimated_cost_usd || 0)).toFixed(6)}
                            {!upload.cost_usd && upload.estimated_cost_usd ? (
                              <span className="text-xs text-green-500 dark:text-green-400 ml-1">est.</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-green-600 dark:text-green-400">
                            💱 ৳{((upload.cost_bdt || 0) || (upload.estimated_cost_bdt || 0)).toFixed(2)}
                            {!upload.cost_bdt && upload.estimated_cost_bdt ? (
                              <span className="text-xs text-green-500 dark:text-green-400 ml-1">est.</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400">
                              👀 {upload.submission_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm space-x-2">
                            <button
                              onClick={() => {
                                setSelectedUpload(upload);
                                setActiveModal("detail");
                              }}
                              className="px-3 py-1 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-medium"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showing {startIndex + 1}-{Math.min(startIndex + ITEMS_PER_PAGE, filteredUploads.length)} of {filteredUploads.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm disabled:opacity-50"
                  >
                    ← Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`px-3 py-1 rounded text-sm ${
                        currentPage === page
                          ? "bg-blue-600 text-white"
                          : "border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm disabled:opacity-50"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}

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
                  rows="2"
                  placeholder="Why reject..."
                  className="w-full px-2 py-1 border border-gray-300 dark:border-gray-700 rounded text-xs bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
              </div>

              {/* Actions - Compact */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleApprove(selectedUpload.id)}
                  disabled={actionInProgress}
                  className="flex-1 px-2 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 font-medium text-xs"
                >
                  ✅ Approve
                </button>
                <button
                  onClick={() => handleReject(selectedUpload.id)}
                  disabled={actionInProgress || !rejectionReason.trim()}
                  className="flex-1 px-2 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 font-medium text-xs"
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
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-md w-full mx-4 p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">📊 Bulk Approval in Progress</h2>

              {bulkApproveProgress.total_items && (
                <div className="space-y-4">
                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Processing: {bulkApproveProgress.processed_items + bulkApproveProgress.failed_items}/{bulkApproveProgress.total_items}
                      </p>
                      <p className="text-sm font-bold text-green-600 dark:text-green-400">
                        {bulkApproveProgress.progress_percent || 0}%
                      </p>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                      <div
                        className="bg-green-500 h-3 rounded-full transition-all"
                        style={{ width: `${bulkApproveProgress.progress_percent || 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-green-50 dark:bg-green-500/10 p-2 rounded">
                      <p className="text-green-700 dark:text-green-400 font-medium">✅ Completed</p>
                      <p className="text-lg font-bold text-green-600 dark:text-green-400">{bulkApproveProgress.processed_items || 0}</p>
                    </div>
                    <div className="bg-red-50 dark:bg-red-500/10 p-2 rounded">
                      <p className="text-red-700 dark:text-red-400 font-medium">❌ Failed</p>
                      <p className="text-lg font-bold text-red-600 dark:text-red-400">{bulkApproveProgress.failed_items || 0}</p>
                    </div>
                  </div>

                  {/* Recent Items */}
                  {bulkApproveProgress.items_progress && (
                    <div className="max-h-48 overflow-y-auto space-y-2 bg-gray-50 dark:bg-gray-800/50 p-3 rounded text-xs">
                      {bulkApproveProgress.items_progress.slice(-5).map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          {item.status === "completed" && <span className="text-green-600">✅</span>}
                          {item.status === "failed" && <span className="text-red-600">❌</span>}
                          {item.status === "processing" && <span className="text-yellow-600">⏳</span>}
                          {item.status === "pending" && <span className="text-gray-600">⋯</span>}
                          <span className="text-gray-600 dark:text-gray-300 truncate">{item.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {actionMsg.text && (
                <div className={`p-3 rounded-lg text-sm ${
                  actionMsg.type === "success"
                    ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
                }`}>
                  {actionMsg.text}
                </div>
              )}

              {bulkApproveProgress.status === "completed" || bulkApproveProgress.status === "failed" ? (
                <button
                  onClick={() => {
                    setActiveModal(null);
                    setBulkApproveJob(null);
                    setBulkApproveProgress({});
                  }}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
                >
                  Close
                </button>
              ) : (
                <p className="text-center text-xs text-gray-500 dark:text-gray-400">
                  Processing... Please wait
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
