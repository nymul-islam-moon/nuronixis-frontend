import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchPendingUploads, approveUpload, rejectUpload } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function AdminProductUploadReview() {
  useAuthGuard("admin");
  const queryClient = useQueryClient();

  const [selectedPageId, setSelectedPageId] = useState(null);
  const [selectedUploads, setSelectedUploads] = useState(new Set());
  const [activeModal, setActiveModal] = useState(null);
  const [selectedUpload, setSelectedUpload] = useState(null);
  const [adminNotes, setAdminNotes] = useState("");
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
    queryFn: () => fetchPendingUploads(0, 1000)
  });

  const pages = pagesData?.items ?? [];
  const uploads = uploadsData?.data ?? [];

  // Group uploads by page and count
  const uploadsByPage = uploads.reduce((acc, upload) => {
    if (!acc[upload.page_id]) {
      acc[upload.page_id] = [];
    }
    acc[upload.page_id].push(upload);
    return acc;
  }, {});

  // Get page details
  const getPageName = (pageId) => {
    const page = pages.find(p => p.id === pageId);
    return page?.page_name || page?.page_username || "Unknown";
  };

  // Get uploads for selected page (or all if none selected)
  const pageUploads = selectedPageId ? (uploadsByPage[selectedPageId] || []) : uploads;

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

  // Action handlers
  const handleApprove = async (uploadId) => {
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      await approveUpload(uploadId, { admin_notes: adminNotes });
      setActionMsg({ type: "success", text: "✅ Approved! Product is being enriched..." });
      setAdminNotes("");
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
      setAdminNotes("");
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
        await approveUpload(uploadId, { admin_notes: "" });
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

        {/* Page List Filter */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">📋 Filter by Page</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* All Pages Button */}
            <button
              onClick={() => {
                setSelectedPageId(null);
                setSelectedUploads(new Set());
              }}
              className={`p-4 rounded-lg border-2 transition text-left ${
                selectedPageId === null
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10"
                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <p className={`font-medium ${selectedPageId === null ? "text-blue-900 dark:text-blue-100" : "text-gray-900 dark:text-white"}`}>
                📦 All Pages
              </p>
              <p className={`text-sm mt-1 ${selectedPageId === null ? "text-blue-700 dark:text-blue-300" : "text-gray-600 dark:text-gray-400"}`}>
                {uploads.length} pending products
              </p>
            </button>

            {/* Individual Page Buttons */}
            {pages.map((page) => {
              const count = uploadsByPage[page.id]?.length || 0;
              return count > 0 ? (
                <button
                  key={page.id}
                  onClick={() => {
                    setSelectedPageId(page.id);
                    setSelectedUploads(new Set());
                  }}
                  className={`p-4 rounded-lg border-2 transition text-left ${
                    selectedPageId === page.id
                      ? "border-green-500 bg-green-50 dark:bg-green-500/10"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <p className={`font-medium truncate ${selectedPageId === page.id ? "text-green-900 dark:text-green-100" : "text-gray-900 dark:text-white"}`}>
                    📄 {page.page_name || page.page_username}
                  </p>
                  <p className={`text-sm mt-1 ${selectedPageId === page.id ? "text-green-700 dark:text-green-300" : "text-gray-600 dark:text-gray-400"}`}>
                    {count} pending product{count !== 1 ? "s" : ""}
                  </p>
                </button>
              ) : null;
            })}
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
                const totalTokens = selected.reduce((s, u) => {
                  const actual = (u.tokens_input || 0) + (u.tokens_output || 0);
                  return s + (actual || u.estimated_tokens || 0);
                }, 0);
                const totalUsd = selected.reduce((s, u) => s + ((u.cost_usd || 0) || (u.estimated_cost_usd || 0)), 0);
                const totalBdt = selected.reduce((s, u) => s + ((u.cost_bdt || 0) || (u.estimated_cost_bdt || 0)), 0);
                const hasEstimates = selected.some(u => !u.cost_usd && u.estimated_cost_usd);
                return (
                  <div className="text-right space-y-1">
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                      🔢 {totalTokens} tokens | 💵 ${totalUsd.toFixed(3)} | 💱 ৳{Math.round(totalBdt)}
                      {hasEstimates && <span className="ml-2 text-blue-600">est.</span>}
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
            {selectedPageId ? `No pending submissions for this page` : "No pending submissions"}
          </div>
        ) : (
          <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                {/* Header */}
                <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedUploads.size === uploads.length && uploads.length > 0}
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
                          💵 ${((upload.cost_usd || 0) || (upload.estimated_cost_usd || 0)).toFixed(3)}
                          {!upload.cost_usd && upload.estimated_cost_usd ? (
                            <span className="text-xs text-green-500 dark:text-green-400 ml-1">est.</span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-green-600 dark:text-green-400">
                          💱 ৳{Math.round((upload.cost_bdt || 0) || (upload.estimated_cost_bdt || 0))}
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
                        💵 Cost USD: ${(displayCostUsd || 0).toFixed(3)} {isEstimate ? <span className="text-xs text-blue-700">(est.)</span> : ""}
                      </p>
                      <p className="font-medium text-blue-900 dark:text-blue-100">
                        💱 Cost BDT: ৳{Math.round(displayCostBdt || 0)} {isEstimate ? <span className="text-xs text-blue-700">(est.)</span> : ""}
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

              {/* Approve */}
              <div className="space-y-2 border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Admin Notes (optional)</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                />
                <button
                  onClick={() => handleApprove(selectedUpload.id)}
                  disabled={actionInProgress}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium text-sm"
                >
                  ✅ Approve & Enrich
                </button>
              </div>

              {/* Reject */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Rejection Reason</label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows="2"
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

              {/* Close */}
              <button
                onClick={() => {
                  setActiveModal(null);
                  setSelectedUpload(null);
                  setAdminNotes("");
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
