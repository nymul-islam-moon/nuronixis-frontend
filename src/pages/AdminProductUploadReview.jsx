import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPages, fetchPendingUploads, getUploadDetails, approveUpload, rejectUpload } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function AdminProductUploadReview() {
  useAuthGuard("admin");
  const queryClient = useQueryClient();

  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedUploads, setSelectedUploads] = useState(new Set());
  const [activeModal, setActiveModal] = useState(null); // "detail", "bulkReject"
  const [selectedUploadDetail, setSelectedUploadDetail] = useState(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [bulkRejectionReason, setBulkRejectionReason] = useState("");
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);
  const [pagination, setPagination] = useState(0);

  const itemsPerPage = 10;

  const { data: pagesData } = useQuery({
    queryKey: ["pages"],
    queryFn: () => fetchPages()
  });

  const { data: allUploads, isLoading: uploadsLoading, refetch: refetchUploads } = useQuery({
    queryKey: ["pending-uploads"],
    queryFn: () => fetchPendingUploads(0, 1000)
  });

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ["upload-detail", selectedUploadDetail?.id],
    queryFn: () => selectedUploadDetail ? getUploadDetails(selectedUploadDetail.id) : null,
    enabled: !!selectedUploadDetail && activeModal === "detail"
  });

  const pages = pagesData?.items ?? [];
  const allUploadsList = allUploads?.data ?? [];

  const pageUploads = useMemo(() => {
    if (!selectedPage) return [];
    return allUploadsList.filter(u => u.page_id === selectedPage);
  }, [selectedPage, allUploadsList]);

  const totalPages = Math.ceil(pageUploads.length / itemsPerPage);
  const paginatedUploads = pageUploads.slice(
    pagination * itemsPerPage,
    (pagination + 1) * itemsPerPage
  );

  const toggleUploadSelection = (uploadId) => {
    const newSet = new Set(selectedUploads);
    if (newSet.has(uploadId)) {
      newSet.delete(uploadId);
    } else {
      newSet.add(uploadId);
    }
    setSelectedUploads(newSet);
  };

  const selectAllOnPage = () => {
    if (selectedUploads.size === paginatedUploads.length && paginatedUploads.length > 0) {
      setSelectedUploads(new Set());
    } else {
      setSelectedUploads(new Set(paginatedUploads.map(u => u.id)));
    }
  };

  const handleApprove = async (uploadId) => {
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      await approveUpload(uploadId, { admin_notes: adminNotes });
      setActionMsg({ type: "success", text: "✅ Approved! Product is being enriched..." });
      await refetchUploads();
      setAdminNotes("");
      setTimeout(() => {
        setActiveModal(null);
        setSelectedUploadDetail(null);
        setActionMsg({ type: "", text: "" });
      }, 1500);
    } catch (err) {
      setActionMsg({ type: "error", text: "Error: " + err.message });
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
      await refetchUploads();
      setRejectionReason("");
      setAdminNotes("");
      setTimeout(() => {
        setActiveModal(null);
        setSelectedUploadDetail(null);
        setActionMsg({ type: "", text: "" });
      }, 1500);
    } catch (err) {
      setActionMsg({ type: "error", text: "Error: " + err.message });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedUploads.size === 0) return;
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    let approved = 0;
    for (const uploadId of selectedUploads) {
      try {
        await approveUpload(uploadId, { admin_notes: "" });
        approved++;
      } catch (err) {
        console.error(err);
      }
    }
    setActionMsg({ type: "success", text: `✅ Approved ${approved}/${selectedUploads.size} products` });
    setSelectedUploads(new Set());
    await refetchUploads();
    setActionInProgress(false);
  };

  const handleBulkReject = async () => {
    if (selectedUploads.size === 0 || !bulkRejectionReason.trim()) {
      setActionMsg({ type: "error", text: "Select products and enter rejection reason" });
      return;
    }
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    let rejected = 0;
    for (const uploadId of selectedUploads) {
      try {
        await rejectUpload(uploadId, { rejection_reason: bulkRejectionReason });
        rejected++;
      } catch (err) {
        console.error(err);
      }
    }
    setActionMsg({ type: "success", text: `✗ Rejected ${rejected}/${selectedUploads.size} products` });
    setSelectedUploads(new Set());
    setBulkRejectionReason("");
    await refetchUploads();
    setActiveModal(null);
    setActionInProgress(false);
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">🔍 Product Review</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Select a page to review its product submissions
          </p>
        </div>

        {/* Page Selector */}
        {!selectedPage ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pages.map((page) => {
              const pageUploadCount = allUploadsList.filter(u => u.page_id === page.id).length;
              return (
                <button
                  key={page.id}
                  onClick={() => {
                    setSelectedPage(page.id);
                    setPagination(0);
                    setSelectedUploads(new Set());
                  }}
                  className="p-6 rounded-xl border-2 border-gray-200 dark:border-gray-800 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition text-left"
                >
                  <p className="font-semibold text-gray-900 dark:text-white">{page.page_name || page.page_username}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{page.page_username}</p>
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                    <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{pageUploadCount}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">pending submissions</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Back Button & Page Info */}
            <button
              onClick={() => {
                setSelectedPage(null);
                setSelectedUploads(new Set());
                setPagination(0);
              }}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300"
            >
              ← Back to Pages
            </button>

            <div className="bg-white dark:bg-white/[0.03] rounded-xl border border-gray-200 dark:border-gray-800 p-4">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {pages.find(p => p.id === selectedPage)?.page_name || pages.find(p => p.id === selectedPage)?.page_username || "Unknown Page"} ({pageUploads.length} submissions)
              </p>
            </div>

            {/* Bulk Actions */}
            {selectedUploads.size > 0 && (
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    {selectedUploads.size} product{selectedUploads.size !== 1 ? 's' : ''} selected
                  </p>
                  {(() => {
                    const selectedItems = paginatedUploads.filter(u => selectedUploads.has(u.id));
                    const totalUsd = selectedItems.reduce((sum, u) => sum + (u.cost_usd || 0), 0);
                    const totalBdt = selectedItems.reduce((sum, u) => sum + (u.cost_bdt || 0), 0);
                    const totalTokens = selectedItems.reduce((sum, u) => sum + ((u.tokens_input || 0) + (u.tokens_output || 0)), 0);
                    return (
                      <div className="text-right space-y-1">
                        <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                          🔢 Total Tokens: {totalTokens}
                        </p>
                        <p className="text-xs font-medium text-green-700 dark:text-green-300">
                          💵 Cost: ${totalUsd.toFixed(3)} USD | 💱 ৳{Math.round(totalBdt)} BDT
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
                    ✅ Accept Selected
                  </button>
                  <button
                    onClick={() => setActiveModal("bulkReject")}
                    disabled={actionInProgress}
                    className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
                  >
                    ❌ Reject Selected
                  </button>
                </div>
              </div>
            )}

            {/* Error/Success Message */}
            {actionMsg.text && (
              <div
                className={`p-4 rounded-lg text-sm ${
                  actionMsg.type === "success"
                    ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                }`}
              >
                {actionMsg.text}
              </div>
            )}

            {/* Products List */}
            {uploadsLoading ? (
              <div className="text-center py-12 text-gray-500">Loading...</div>
            ) : pageUploads.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No pending submissions</div>
            ) : (
              <div className="space-y-3">
                {/* Select All */}
                {paginatedUploads.length > 0 && (
                  <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={selectedUploads.size === paginatedUploads.length && paginatedUploads.length > 0}
                      onChange={selectAllOnPage}
                      className="w-4 h-4 rounded border-gray-300 text-brand-600"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-400">
                      Select all on this page ({paginatedUploads.length})
                    </span>
                  </div>
                )}

                {/* Product Rows */}
                {paginatedUploads.map((upload) => (
                  <div
                    key={upload.id}
                    className={`p-4 rounded-lg border transition ${
                      selectedUploads.has(upload.id)
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                        : "border-gray-200 dark:border-gray-800"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedUploads.has(upload.id)}
                        onChange={() => toggleUploadSelection(upload.id)}
                        className="mt-1 w-4 h-4 rounded border-gray-300 text-brand-600"
                      />
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900 dark:text-white">{upload.product_name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {upload.category && `${upload.category} • `}
                              {upload.post_link}
                            </p>
                          </div>
                          <div className="text-right ml-4 space-y-1">
                            {(upload.tokens_input || upload.tokens_output) && (
                              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                🔢 {(upload.tokens_input || 0) + (upload.tokens_output || 0)} tokens
                              </p>
                            )}
                            {(upload.cost_usd || upload.cost_bdt) && (
                              <>
                                <p className="text-xs font-medium text-green-600 dark:text-green-400">
                                  💵 ${upload.cost_usd?.toFixed(3) || "0.000"} USD
                                </p>
                                <p className="text-xs text-green-600 dark:text-green-400">
                                  💱 ৳{Math.round(upload.cost_bdt || 0)} BDT
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                        {!upload.is_valid && upload.validation_errors && (
                          <div className="mt-2 space-y-1">
                            {upload.validation_errors.map((err, i) => (
                              <p key={i} className="text-xs text-red-600 dark:text-red-400">
                                ⚠️ {err.field}: {err.error}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setSelectedUploadDetail(upload);
                          setActiveModal("detail");
                        }}
                        className="flex-shrink-0 p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                        title="View details"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-800">
                <button
                  onClick={() => setPagination(Math.max(0, pagination - 1))}
                  disabled={pagination === 0}
                  className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-400 disabled:opacity-50"
                >
                  ← Previous
                </button>
                <span className="text-xs text-gray-500">Page {pagination + 1} of {totalPages}</span>
                <button
                  onClick={() => setPagination(Math.min(totalPages - 1, pagination + 1))}
                  disabled={pagination === totalPages - 1}
                  className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-400 disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Detail Modal */}
        {activeModal === "detail" && selectedUploadDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto mx-4">
              <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-6 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Product Details</h2>
                <button
                  onClick={() => {
                    setActiveModal(null);
                    setSelectedUploadDetail(null);
                    setAdminNotes("");
                    setRejectionReason("");
                  }}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-6">
                {detailLoading ? (
                  <p className="text-gray-500">Loading details...</p>
                ) : detailData?.data ? (
                  <>
                    {/* Product Info */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
                        Product Information
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">Name</p>
                          <p className="font-medium text-gray-900 dark:text-white">{detailData.data.product_name}</p>
                        </div>
                        {detailData.data.category && (
                          <div>
                            <p className="text-gray-600 dark:text-gray-400">Category</p>
                            <p className="font-medium text-gray-900 dark:text-white">{detailData.data.category}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">Post Link</p>
                          <a
                            href={detailData.data.post_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-600 dark:text-brand-400 hover:underline break-all"
                          >
                            {detailData.data.post_link}
                          </a>
                        </div>
                        {detailData.data.description && (
                          <div>
                            <p className="text-gray-600 dark:text-gray-400">Description</p>
                            <p className="text-gray-900 dark:text-white">{detailData.data.description}</p>
                          </div>
                        )}
                        {detailData.data.price && (
                          <div>
                            <p className="text-gray-600 dark:text-gray-400">Price</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              ৳{parseFloat(detailData.data.price).toFixed(0)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Validation */}
                    <div className="border-t border-gray-200 dark:border-gray-800 pt-6">
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
                        Validation Status
                      </h3>
                      {detailData.data.is_valid ? (
                        <div className="p-3 bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 rounded text-sm">
                          ✅ All fields validated
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {detailData.data.validation_errors?.map((err, i) => (
                            <div key={i} className="p-3 bg-red-50 dark:bg-red-500/10 rounded">
                              <p className="font-medium text-red-700 dark:text-red-400 text-sm">
                                <strong>{err.field}:</strong> {err.error}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Section */}
                    <div className="border-t border-gray-200 dark:border-gray-800 pt-6 space-y-4">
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
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Admin Notes (optional)
                        </label>
                        <textarea
                          value={adminNotes}
                          onChange={(e) => setAdminNotes(e.target.value)}
                          placeholder="Any notes for page owner..."
                          rows="2"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                        />
                        <button
                          onClick={() => handleApprove(selectedUploadDetail.id)}
                          disabled={actionInProgress || !detailData.data.is_valid}
                          className="w-full px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
                        >
                          {actionInProgress ? "Processing..." : "✅ Accept & Enrich"}
                        </button>
                      </div>

                      {/* Reject */}
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Rejection Reason <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="What needs to be fixed? Page owner will see this message."
                          rows="3"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                        />
                        <button
                          onClick={() => handleReject(selectedUploadDetail.id)}
                          disabled={actionInProgress || !rejectionReason.trim()}
                          className="w-full px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
                        >
                          {actionInProgress ? "Processing..." : "❌ Reject"}
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* Bulk Reject Modal */}
        {activeModal === "bulkReject" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-md w-full mx-4 p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                Reject {selectedUploads.size} Product{selectedUploads.size !== 1 ? 's' : ''}
              </h2>

              {actionMsg.text && (
                <div
                  className={`p-3 rounded-lg text-sm mb-4 ${
                    actionMsg.type === "success"
                      ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                      : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                  }`}
                >
                  {actionMsg.text}
                </div>
              )}

              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                value={bulkRejectionReason}
                onChange={(e) => setBulkRejectionReason(e.target.value)}
                placeholder="This reason will be sent to all selected products..."
                rows="4"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm mb-4"
              />

              <div className="flex gap-2">
                <button
                  onClick={() => setActiveModal(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkReject}
                  disabled={actionInProgress}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
                >
                  {actionInProgress ? "Processing..." : "Reject All"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
