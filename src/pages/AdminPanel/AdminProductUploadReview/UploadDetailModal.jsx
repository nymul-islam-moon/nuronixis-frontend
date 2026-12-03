import { variantLabel } from "../../../utils/variants";

export default function UploadDetailModal({ d }) {
  const { activeModal, setActiveModal, selectedUpload, setSelectedUpload, rejectionReason, setRejectionReason, actionMsg, setActionMsg, actionInProgress, handleApprove, handleReject } = d;
  return (
    <>
  {/* ── Detail modal ── */}
  {activeModal === "detail" && selectedUpload && (
    <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
      <div className="rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-w-sm w-full max-h-[85vh] overflow-y-auto mx-4 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
              {selectedUpload.code ? <span className="mr-1.5 text-xs font-bold text-blue-600 dark:text-blue-400">P{selectedUpload.code}</span> : null}
              {(selectedUpload._group?.length > 1 ? selectedUpload.base_name : null) || selectedUpload.product_name}
            </h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">ID: {selectedUpload.id.slice(0, 8)}…</p>
          </div>
          <button
            onClick={() => { setActiveModal(null); setSelectedUpload(null); setRejectionReason(""); setActionMsg({ type: "", text: "" }); }}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {selectedUpload.category && (
            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
              <p className="text-gray-400 dark:text-gray-500 mb-1">Category</p>
              <p className="font-semibold text-gray-900 dark:text-white truncate">{selectedUpload.category}</p>
            </div>
          )}
          {selectedUpload.price != null && !(selectedUpload._group?.length > 1) && (
            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
              <p className="text-gray-400 dark:text-gray-500 mb-1">Price</p>
              <p className="font-semibold text-gray-900 dark:text-white">
                ৳{selectedUpload.price}
                {selectedUpload.discount_price != null && (
                  <span className="ml-1 line-through text-gray-400 font-normal">৳{selectedUpload.discount_price}</span>
                )}
              </p>
            </div>
          )}
          {selectedUpload.stock != null && !(selectedUpload._group?.length > 1) && (
            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
              <p className="text-gray-400 dark:text-gray-500 mb-1">Stock</p>
              <p className="font-semibold text-gray-900 dark:text-white">{selectedUpload.stock}</p>
            </div>
          )}
        </div>

        {selectedUpload._group?.length > 1 && (
          <div className="bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-xl text-xs space-y-1" data-testid="review-variants">
            <p className="text-gray-400 dark:text-gray-500 mb-1 font-medium uppercase tracking-wide">
              {selectedUpload._group.length} variants — approved or rejected together
            </p>
            {selectedUpload._group.map((v) => (
              <p key={v.id} className="flex justify-between gap-2 text-gray-700 dark:text-gray-300">
                <span>{variantLabel(v) || v.product_name}</span>
                <span className="font-semibold">
                  {v.price != null ? `৳${Math.round(v.discount_price ?? v.price)}` : "—"}{v.stock != null ? ` · ${v.stock} pcs` : ""}
                </span>
              </p>
            ))}
          </div>
        )}

        {/* Description preview */}
        {selectedUpload.description && (
          <div className="bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-xl text-xs">
            <p className="text-gray-400 dark:text-gray-500 mb-1 font-medium uppercase tracking-wide">Description</p>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-4">{selectedUpload.description}</p>
          </div>
        )}

        {/* Post link */}
        {selectedUpload.post_link && (
          <div className="bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-xl text-xs">
            <p className="text-gray-400 dark:text-gray-500 mb-1 font-medium uppercase tracking-wide">Post Link</p>
            <a
              href={selectedUpload.post_link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 dark:text-blue-400 hover:underline break-all"
            >
              {selectedUpload.post_link}
            </a>
          </div>
        )}

        {/* Inline message */}
        {actionMsg.text && (
          <div className={`px-3 py-2 rounded-xl text-xs font-medium ${
            actionMsg.type === "error"
              ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
              : "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
          }`}>
            {actionMsg.text}
          </div>
        )}

        {/* Reject reason */}
        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1.5">
            Rejection reason <span className="text-gray-400">(required to reject)</span>
          </label>
          <textarea
            autoComplete="off"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
            placeholder="Provide reason for rejection…"
            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-[3px] focus:ring-red-500/10 focus:border-red-300 dark:focus:border-red-800 resize-none"
          />
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => handleApprove(selectedUpload)}
            disabled={actionInProgress}
            className="flex-1 h-10 rounded-xl bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            ✅ Approve
          </button>
          <button
            onClick={() => handleReject(selectedUpload)}
            disabled={actionInProgress || !rejectionReason.trim()}
            className="flex-1 h-10 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            ❌ Reject
          </button>
        </div>
      </div>
    </div>
  )}
    </>
  );
}
