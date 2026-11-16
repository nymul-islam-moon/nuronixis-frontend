import { useApprovalJobs } from "../context/ApprovalJobContext";

const STALL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Aggregated in-table progress bar for a page's approval jobs.
 * Sums progress across all concurrent jobs for the given pageId.
 * Renders nothing when there are no active jobs for this page.
 */
export default function ApprovalProgressBar({ pageId, pageName }) {
  const { getJobs, dismissAllJobs } = useApprovalJobs();
  const jobsForPage = getJobs(pageId);
  if (!jobsForPage || jobsForPage.length === 0) return null;

  // Count products (a product with all its variants counts once) when every job reports them;
  // older jobs and CSV imports only report rows.
  const byProduct = jobsForPage.every((j) => j.progress?.total_products != null);
  const sum = (field) => jobsForPage.reduce((s, j) => s + (j.progress?.[field] ?? 0), 0);
  const total     = byProduct ? sum("total_products") : sum("total_items");
  const failed    = byProduct ? sum("failed_products") : sum("failed_items");
  const done      = byProduct ? sum("done_products") : sum("processed_items") + failed;
  const items     = jobsForPage.flatMap((j) => j.progress?.items_progress ?? []);
  const earliestStart = Math.min(...jobsForPage.map((j) => j.startedAt));
  const errors    = jobsForPage.filter((j) => j.status === "failed" && j.error).map((j) => j.error);

  const anyProcessing = jobsForPage.some((j) => j.status === "processing");
  const anyFailed     = jobsForPage.some((j) => j.status === "failed");
  const status =
    anyProcessing ? "processing" :
    anyFailed     ? "failed"     :
                    "completed";

  // A job the backend reports as completed has handled every item: show it
  // as complete even if the running counters briefly lag behind the status.
  const percent = status === "completed" ? 100 : total > 0 ? Math.round((done / total) * 100) : 0;

  const isStalled = status === "processing" && Date.now() - earliestStart > STALL_MS;
  const isDone    = status === "completed" || status === "failed" || isStalled;

  const barColor =
    status === "completed" ? "bg-green-500" :
    status === "failed"    ? "bg-red-500"   :
    isStalled              ? "bg-amber-500" :
                             "bg-blue-500";

  const wrapperColor =
    status === "completed"
      ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-500/10"
      : status === "failed"
      ? "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-500/10"
      : isStalled
      ? "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-500/10"
      : "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-500/10";

  const textColor =
    status === "completed" ? "text-green-700 dark:text-green-400" :
    status === "failed"    ? "text-red-700 dark:text-red-400"     :
    isStalled              ? "text-amber-700 dark:text-amber-400" :
                             "text-blue-700 dark:text-blue-400";

  const jobCountSuffix = jobsForPage.length > 1 ? ` (${jobsForPage.length} jobs)` : "";

  const headline =
    status === "completed"
      ? `Done — ${total - failed}/${total} enriched${failed > 0 ? `, ${failed} failed` : ""}${jobCountSuffix}`
      : status === "failed"
      ? `Failed — ${errors[0] || "Unknown error"}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ""}`
      : isStalled
      ? "Job may have stalled — check the Failed Products table"
      : `Approving — ${done}/${total} products processed${jobCountSuffix}`;

  return (
    <div className={`mx-5 my-3 rounded-xl border px-5 py-4 ${wrapperColor}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {status === "processing" && !isStalled && (
            <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-blue-300 border-t-blue-600 animate-spin flex-shrink-0" />
          )}
          {status === "completed" && <span className="flex-shrink-0">✅</span>}
          {(status === "failed" || isStalled) && <span className="flex-shrink-0">{isStalled ? "⚠️" : "❌"}</span>}
          <div>
            {pageName && (
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-2">{pageName}</span>
            )}
            <span className={`text-sm font-semibold ${textColor}`}>{headline}</span>
          </div>
        </div>
        {isDone && (
          <button
            onClick={() => dismissAllJobs(pageId)}
            className="ml-4 flex-shrink-0 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            Dismiss
          </button>
        )}
      </div>

      {/* Progress bar */}
      {total > 0 && (
        <div className="mb-2">
          <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {percent}%{failed > 0 ? ` — ${failed} failed` : ""}
          </p>
        </div>
      )}

      {/* Per-item status list (combined across jobs) */}
      {items.length > 0 && (
        <div className="space-y-0.5 max-h-32 overflow-y-auto pr-1">
          {items.map((item) => (
            <div key={item.upload_id} className="flex items-start gap-2 text-xs">
              <span className="flex-shrink-0 mt-0.5">
                {item.status === "completed" ? "✅" :
                 item.status === "failed"    ? "❌" :
                 item.status === "processing"? "⏳" : "⬜"}
              </span>
              <span className={`truncate ${
                item.status === "failed"    ? "text-red-600 dark:text-red-400" :
                item.status === "completed" ? "text-green-700 dark:text-green-300" :
                                             "text-gray-600 dark:text-gray-400"
              }`}>
                {(item.message || item.upload_id).replace(/^\s*(✅|❌|⏳|⚠️|⬜)\s*/, "")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
