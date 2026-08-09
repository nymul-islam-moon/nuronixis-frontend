import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchPendingUploads, approveUpload, rejectUpload } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

const ITEMS_PER_PAGE = 10;

export default function AdminProductUploadReview() {
  useAuthGuard("admin");

  const [selectedPageId, setSelectedPageId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUploads, setSelectedUploads] = useState(new Set());
  const [activeModal, setActiveModal] = useState(null);
  const [selectedUpload, setSelectedUpload] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);
  const [bulkRejectionReason, setBulkRejectionReason] = useState("");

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

  // Get page name
  const getPageName = (pageId) => {
    const page = pages.find(p => p.id === pageId);
    return page?.page_name || page?.page_username || "Unknown";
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

  // Selection handlers
  const toggleSelection = (uploadId) => {
    const newSet = new Set(selectedUploads);
    if (newSet.has(uploadId)) {
      newSet.delete(uploadId);
    } else {
      newSet.add(uploadId);
    }
    setSelectedUploads(newSet);
  };

  const selectAll = () => {
    if (selectedUploads.size === pageUploads.length) {
      setSelectedUploads(new Set());
    } else {
      setSelectedUploads(new Set(pageUploads.map(u => u.id)));
    }
  };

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

  const handleBulkApprove = async () => {
    if (selectedUploads.size === 0) return;
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    let successCount = 0;
    for (const uploadId of selectedUploads) {
      try {
        await approveUpload(uploadId, {});
        successCount++;
      } catch (err) {
        console.error(err);
      }
    }
    setActionMsg({ type: "success", text: `✅ Approved ${successCount}/${selectedUploads.size} products` });
    setSelectedUploads(new Set());
    await refetchUploads();
    setActionInProgress(false);
    setTimeout(() => setActionMsg({ type: "", text: "" }), 2000);
  };

  const handleBulkReject = async () => {
    if (selectedUploads.size === 0 || !bulkRejectionReason.trim()) {
      setActionMsg({ type: "error", text: "❌ Select products and enter rejection reason" });
      return;
    }
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    let rejectedCount = 0;
    for (const uploadId of selectedUploads) {
      try {
        await rejectUpload(uploadId, { rejection_reason: bulkRejectionReason });
        rejectedCount++;
      } catch (err) {
        console.error(err);
      }
    }
    setActionMsg({ type: "success", text: `✗ Rejected ${rejectedCount}/${selectedUploads.size} products` });
    setSelectedUploads(new Set());
    setBulkRejectionReason("");
    await refetchUploads();
    setActiveModal(null);
    setActionInProgress(false);
    setTimeout(() => setActionMsg({ type: "", text: "" }), 2000);
  };

  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
    setSelectedUploads(new Set());
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">🔍 Product Review Queue</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Review and approve pending product submissions
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4">
            <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Total Products</p>
            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">{filteredUploads.length}</p>
          </div>
          <div className="bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 rounded-lg p-4">
            <p className="text-sm text-purple-600 dark:text-purple-400 font-medium">Total Tokens (Est.)</p>
            <p className="text-2xl font-bold text-purple-900 dark:text-purple-100 mt-1">🔢 {summaryStats.totalTokens}</p>
          </div>
          <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-lg p-4">
            <p className="text-sm text-green-600 dark:text-green-400 font-medium">Total Cost</p>
            <p className="text-lg font-bold text-green-900 dark:text-green-100 mt-1">
              💵 ${summaryStats.totalCostUsd.toFixed(6)} / 💱 ৳{summaryStats.totalCostBdt.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-4 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg">
          {/* Page Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Filter by Page</label>
            <select
              value={selectedPageId || "all"}
              onChange={(e) => {
                const value = e.target.value;
                setSelectedPageId(value === "all" ? null : value);
                setSelectedUploads(new Set());
                setCurrentPage(1);
                setSearchQuery("");
              }}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">📦 All Pages ({uploads.length} products)</option>
              {pages.map((page) => {
                const count = uploadsByPage[page.id]?.length || 0;
                return count > 0 ? (
                  <option key={page.id} value={page.id}>
                    📄 {page.page_name || page.page_username} ({count} products)
                  </option>
                ) : null;
              })}
            </select>
          </div>

          {/* Search Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Search {selectedPageId && `in ${getPageName(selectedPageId)}`}
            </label>
            <input
              type="text"
              placeholder="Search by product name, category, description..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchQuery && (
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Found {filteredUploads.length} product{filteredUploads.length !== 1 ? "s" : ""}
              </p>
            )}
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedUploads.size > 0 && (
          <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                {selectedUploads.size} selected {selectedPageId && `from ${getPageName(selectedPageId)}`}
              </p>
              {(() => {
                const selected = pageUploads.filter(u => selectedUploads.has(u.id));
                const totalTokens = selected.reduce((s, u) => s + (u.estimated_tokens || 0), 0);
                const totalUsd = selected.reduce((s, u) => s + (u.estimated_cost_usd || 0), 0);
                const totalBdt = selected.reduce((s, u) => s + (u.estimated_cost_bdt || 0), 0);
                return (
                  <div className="text-right space-y-1">
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                      🔢 {totalTokens} tokens | 💵 ${totalUsd.toFixed(6)} | 💱 ৳{totalBdt.toFixed(2)}
                    </p>
                  </div>
                );
              })()}
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={handleBulkApprove}
                disabled={actionInProgress}
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                ✅ Approve All
              </button>
              <button
                onClick={() => setActiveModal("bulkReject")}
                disabled={actionInProgress}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                ❌ Reject All
              </button>
            </div>
          </div>
        )}

        {/* Status Message */}
        {actionMsg.text && (
          <div
            className={`p-4 rounded-lg text-sm ${
              actionMsg.type === "success"
                ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                : actionMsg.type === "error"
                ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                : "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
            }`}
          >
            {actionMsg.text}
          </div>
        )}

        {/* Info Note */}
        <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-lg p-3 text-sm text-green-700 dark:text-green-300">
          ✅ <strong>Estimated tokens shown for all products</strong> — Calculated using tiktoken. Actual tokens will update after approval when LLM enrichment completes.
        </div>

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
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedUploads.size === pageUploads.length && pageUploads.length > 0}
                          onChange={selectAll}
                          className="w-4 h-4 rounded border-gray-300 text-brand-600"
                        />
                      </th>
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
                          className={`hover:bg-gray-50 dark:hover:bg-gray-800/30 transition ${
                            selectedUploads.has(upload.id) ? "bg-blue-50 dark:bg-blue-500/10" : ""
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selectedUploads.has(upload.id)}
                              onChange={() => toggleSelection(upload.id)}
                              className="w-4 h-4 rounded border-gray-300 text-brand-600"
                            />
                          </td>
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

        {/* Detail Modal */}
        {activeModal === "detail" && selectedUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto mx-4 p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Review Product</h2>

              {/* Product Info */}
              <div className="space-y-2 text-sm">
                <p className="text-gray-600 dark:text-gray-400">Name</p>
                <p className="font-medium text-gray-900 dark:text-white">{selectedUpload.product_name}</p>
              </div>

              {selectedUpload.category && (
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600 dark:text-gray-400">Category</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedUpload.category}</p>
                </div>
              )}

              {selectedUpload.description && (
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600 dark:text-gray-400">Description</p>
                  <p className="text-gray-900 dark:text-white">{selectedUpload.description}</p>
                </div>
              )}

              {/* Validation */}
              <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800 text-sm">
                {selectedUpload.is_valid ? (
                  <p className="text-green-700 dark:text-green-400">✅ Validation passed</p>
                ) : (
                  <div className="space-y-1">
                    <p className="text-red-700 dark:text-red-400 font-medium">❌ Validation errors:</p>
                    {selectedUpload.validation_errors?.map((err, i) => (
                      <p key={i} className="text-red-600 dark:text-red-400 text-xs">
                        • {err.field}: {err.error}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Cost & Tokens */}
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-sm space-y-1">
                {(() => {
                  const actualTokens = (selectedUpload.tokens_input || 0) + (selectedUpload.tokens_output || 0);
                  const displayTokens = actualTokens || selectedUpload.estimated_tokens;
                  const displayCostUsd = selectedUpload.cost_usd || selectedUpload.estimated_cost_usd;
                  const displayCostBdt = selectedUpload.cost_bdt || selectedUpload.estimated_cost_bdt;
                  const isEstimate = !actualTokens && selectedUpload.estimated_tokens;

                  return (
                    <>
                      <p className="font-medium text-blue-900 dark:text-blue-100">
                        🔢 Tokens: {displayTokens || 0} {isEstimate ? <span className="text-xs text-blue-700">(estimated)</span> : ""}
                      </p>
                      <p className="font-medium text-blue-900 dark:text-blue-100">
                        💵 Cost USD: ${(displayCostUsd || 0).toFixed(6)} {isEstimate ? <span className="text-xs text-blue-700">(est.)</span> : ""}
                      </p>
                      <p className="font-medium text-blue-900 dark:text-blue-100">
                        💱 Cost BDT: ৳{(displayCostBdt || 0).toFixed(2)} {isEstimate ? <span className="text-xs text-blue-700">(est.)</span> : ""}
                      </p>
                      {isEstimate && (
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 italic">
                          Estimates based on tiktoken calculation. Actual tokens shown after approval.
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              {actionMsg.text && (
                <div
                  className={`p-3 rounded-lg text-sm ${
                    actionMsg.type === "success"
                      ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                      : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                  }`}
                >
                  {actionMsg.text}
                </div>
              )}

              {/* Approve Section - REMOVED: Only show reject */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Reject This Product</h3>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Rejection Reason</label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    rows="3"
                    placeholder="Tell the merchant what needs to be fixed..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                  />
                  <button
                    onClick={() => handleReject(selectedUpload.id)}
                    disabled={actionInProgress}
                    className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium text-sm"
                  >
                    ❌ Reject
                  </button>
                </div>
              </div>

              {/* Approve Button */}
              <button
                onClick={() => handleApprove(selectedUpload.id)}
                disabled={actionInProgress}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium text-sm"
              >
                ✅ Approve & Enrich
              </button>

              {/* Close */}
              <button
                onClick={() => {
                  setActiveModal(null);
                  setSelectedUpload(null);
                  setRejectionReason("");
                  setActionMsg({ type: "", text: "" });
                }}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium text-sm"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Bulk Reject Modal */}
        {activeModal === "bulkReject" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-md w-full mx-4 p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Reject {selectedUploads.size} Products</h2>

              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Rejection Reason *</label>
              <textarea
                value={bulkRejectionReason}
                onChange={(e) => setBulkRejectionReason(e.target.value)}
                rows="4"
                placeholder="This reason will be sent to all selected products..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
              />

              {actionMsg.text && (
                <div className={`p-3 rounded-lg text-sm ${actionMsg.type === "error" ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400" : ""}`}>
                  {actionMsg.text}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setActiveModal(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkReject}
                  disabled={actionInProgress}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium text-sm"
                >
                  Reject All
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
