import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchPendingUploads, getUploadDetails, approveUpload, rejectUpload } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function AdminProductUploadReview() {
  useAuthGuard("admin");
  const queryClient = useQueryClient();

  const [selectedUpload, setSelectedUpload] = useState(null);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");

  const { data: pendingList, isLoading } = useQuery({
    queryKey: ["pending-uploads"],
    queryFn: () => fetchPendingUploads(0, 50)
  });

  const { data: uploadDetail, isLoading: detailLoading } = useQuery({
    queryKey: ["upload-detail", selectedUpload?.id],
    queryFn: () => selectedUpload ? getUploadDetails(selectedUpload.id) : null,
    enabled: !!selectedUpload
  });

  const handleApprove = async () => {
    if (!selectedUpload) return;
    setActionInProgress(true);

    try {
      await approveUpload(selectedUpload.id, { admin_notes: adminNotes });
      queryClient.invalidateQueries({ queryKey: ["pending-uploads"] });
      setSelectedUpload(null);
      setAdminNotes("");
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReject = async () => {
    if (!selectedUpload || !rejectionReason.trim()) {
      alert("Please provide a rejection reason");
      return;
    }
    setActionInProgress(true);

    try {
      await rejectUpload(selectedUpload.id, { rejection_reason: rejectionReason });
      queryClient.invalidateQueries({ queryKey: ["pending-uploads"] });
      setSelectedUpload(null);
      setRejectionReason("");
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setActionInProgress(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">🔍 Product Upload Review</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Pending List */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                📋 Pending ({pendingList?.data?.length || 0})
              </h2>

              {isLoading ? (
                <div className="text-gray-500">Loading...</div>
              ) : pendingList?.data?.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No pending uploads</div>
              ) : (
                <div className="space-y-2">
                  {pendingList?.data?.map((upload) => (
                    <button
                      key={upload.id}
                      onClick={() => setSelectedUpload(upload)}
                      className={`w-full text-left p-3 rounded-lg border transition ${
                        selectedUpload?.id === upload.id
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-500/20"
                          : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"
                      }`}
                    >
                      <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
                        {upload.product_name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {upload.category && `${upload.category} • `}
                        {new Date(upload.created_at).toLocaleDateString()}
                      </p>
                      {!upload.is_valid && (
                        <span className="text-xs text-red-600 dark:text-red-400 mt-1 block">
                          ⚠️ {upload.validation_errors?.length} error(s)
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Detail & Action Panel */}
          <div className="lg:col-span-2">
            {!selectedUpload ? (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-12 text-center">
                <p className="text-gray-500">Select an upload to review</p>
              </div>
            ) : detailLoading ? (
              <div className="text-gray-500">Loading details...</div>
            ) : (
              <div className="space-y-4">
                {/* Product Data */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">📦 Product Data</h3>

                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-gray-600 dark:text-gray-400">Name</p>
                      <p className="font-medium text-gray-900 dark:text-white">{uploadDetail?.data?.product_name}</p>
                    </div>
                    {uploadDetail?.data?.category && (
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Category</p>
                        <p className="font-medium text-gray-900 dark:text-white">{uploadDetail?.data?.category}</p>
                      </div>
                    )}
                    {uploadDetail?.data?.description && (
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Description</p>
                        <p className="text-gray-900 dark:text-white">{uploadDetail?.data?.description}</p>
                      </div>
                    )}
                    {uploadDetail?.data?.price && (
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Price</p>
                        <p className="font-medium text-gray-900 dark:text-white">{uploadDetail?.data?.price} BDT</p>
                      </div>
                    )}
                    {uploadDetail?.data?.stock && (
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Stock</p>
                        <p className="font-medium text-gray-900 dark:text-white">{uploadDetail?.data?.stock}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Validation Status */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">✓ Validation</h3>

                  {uploadDetail?.data?.is_valid ? (
                    <div className="p-3 bg-green-50 dark:bg-green-500/10 rounded text-green-700 dark:text-green-400 text-sm">
                      ✅ All validation passed
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {uploadDetail?.data?.validation_errors?.map((err, i) => (
                        <div key={i} className="p-3 bg-red-50 dark:bg-red-500/10 rounded">
                          <p className="font-medium text-red-700 dark:text-red-400 text-sm">
                            <strong>{err.field}:</strong> {err.error}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Panel */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6 space-y-4">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">✋ Your Action</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Admin Notes (optional)
                    </label>
                    <textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Any notes for the page owner..."
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleApprove}
                      disabled={actionInProgress || !uploadDetail?.data?.is_valid}
                      className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                    >
                      {actionInProgress ? "..." : "✅ Approve"}
                    </button>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Rejection Reason (if rejecting)
                    </label>
                    <textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain what needs to be fixed..."
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                    />
                  </div>

                  <button
                    onClick={handleReject}
                    disabled={actionInProgress}
                    className="w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50"
                  >
                    {actionInProgress ? "..." : "❌ Reject"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
