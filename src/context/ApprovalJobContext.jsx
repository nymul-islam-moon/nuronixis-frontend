import { createContext, useCallback, useContext, useRef, useState } from "react";
import { deleteAdminJob, streamAdminJobProgress } from "../api";
import { logError, logInfo } from "../logger";

const ApprovalJobContext = createContext(null);

/**
 * Global context that tracks one approval job per page.
 * Jobs survive React navigation — the component that started the job can
 * unmount and the polling continues. When admin returns to the same page,
 * the progress bar restores from context state.
 *
 * Job state shape:
 *   { jobId, pageName, status, progress, error, startedAt }
 *   status: "processing" | "completed" | "failed"
 */
export function ApprovalJobProvider({ children }) {
  const [jobs, setJobs] = useState({});      // { pageId: jobState }
  const stopFns = useRef({});                // { pageId: stopStreamFn }

  const _setJob = useCallback((pageId, patch) => {
    setJobs((prev) => ({
      ...prev,
      [pageId]: { ...prev[pageId], ...patch },
    }));
  }, []);

  const startJob = useCallback((pageId, jobId, totalItems = 0, pageName = "") => {
    logInfo("[ApprovalJobContext] Starting job", { pageId, jobId, totalItems });

    // Stop any previous stream for this page
    if (stopFns.current[pageId]) {
      stopFns.current[pageId]();
    }

    setJobs((prev) => ({
      ...prev,
      [pageId]: {
        jobId,
        pageName,
        status: "processing",
        progress: {
          total_items: totalItems,
          processed_items: 0,
          failed_items: 0,
          progress_percent: 0,
          items_progress: [],
          error_message: null,
        },
        error: null,
        startedAt: Date.now(),
      },
    }));

    const stop = streamAdminJobProgress(
      jobId,
      (data) => {
        _setJob(pageId, { progress: data });
      },
      (data) => {
        const finalStatus = data.final_status || data.status;
        const succeeded = finalStatus === "completed";
        logInfo("[ApprovalJobContext] Job done", { pageId, jobId, finalStatus });
        _setJob(pageId, {
          status: succeeded ? "completed" : "failed",
          progress: data,
          error: succeeded ? null : (data.error_message || "Job failed"),
        });
        delete stopFns.current[pageId];
        // Auto-dismiss success bars after 30 s
        if (succeeded) {
          setTimeout(() => dismissJob(pageId, jobId), 30_000);
        }
      },
      (err) => {
        logError("[ApprovalJobContext] Stream error", { pageId, jobId, error: String(err) });
        _setJob(pageId, {
          status: "failed",
          error: String(err),
        });
        delete stopFns.current[pageId];
      },
    );

    stopFns.current[pageId] = stop;
  }, [_setJob]);

  const dismissJob = useCallback((pageId, jobId) => {
    logInfo("[ApprovalJobContext] Dismissing job", { pageId });
    if (stopFns.current[pageId]) {
      stopFns.current[pageId]();
      delete stopFns.current[pageId];
    }
    setJobs((prev) => {
      const next = { ...prev };
      delete next[pageId];
      return next;
    });
    // Fire-and-forget cleanup of the DB row
    const id = jobId || null;
    if (id) deleteAdminJob(id).catch(() => {});
  }, []);

  const getJob = useCallback((pageId) => jobs[pageId] ?? null, [jobs]);

  return (
    <ApprovalJobContext.Provider value={{ jobs, startJob, dismissJob, getJob }}>
      {children}
    </ApprovalJobContext.Provider>
  );
}

export function useApprovalJobs() {
  const ctx = useContext(ApprovalJobContext);
  if (!ctx) throw new Error("useApprovalJobs must be used inside <ApprovalJobProvider>");
  return ctx;
}
