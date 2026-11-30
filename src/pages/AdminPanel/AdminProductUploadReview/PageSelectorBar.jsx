import { PageCombobox } from "../AdminProductUploadReviewParts";

export default function PageSelectorBar({ d }) {
  const { jobs, selectedPageId, actionMsg, actionInProgress, pages, uploadsByPage, pageUploadsRaw, rawGroupCount, handlePageSelect, handleApproveAll, selectedPageName, hasActiveJob } = d;
  return (
    <>
  {/* ── Page selector + Approve All ── */}
  <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] px-5 py-4 sm:px-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Select Page</p>
        <PageCombobox
          pages={pages}
          uploadsByPage={uploadsByPage}
          jobs={jobs}
          value={selectedPageId}
          onChange={handlePageSelect}
        />
      </div>

      <div className="flex flex-col items-start sm:items-end gap-2">
        {selectedPageId && pageUploadsRaw.length > 0 && (
          <button
            onClick={handleApproveAll}
            disabled={actionInProgress}
            title={`Approve all for ${selectedPageName}`}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Approve all ({rawGroupCount})
          </button>
        )}
        {hasActiveJob && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            ⏳ A job is running for this page — new approvals will queue alongside it.
          </p>
        )}
      </div>
    </div>

    {/* Inline feedback */}
    {actionMsg.text && (
      <div className={`mt-3 px-4 py-3 rounded-xl text-sm font-medium ${
        actionMsg.type === "success"
          ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
          : actionMsg.type === "error"
          ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
          : "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
      }`}>
        {actionMsg.text}
      </div>
    )}
  </div>
    </>
  );
}
