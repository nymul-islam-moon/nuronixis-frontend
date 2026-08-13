import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { deleteAdminJob, fetchActiveAdminJobs, streamAdminJobProgress } from "../api";
import { logError, logInfo } from "../logger";

const ApprovalJobContext = createContext(null);

/**
 * Global context that tracks one approval job per page.
 * Jobs survive React navigation — the component that started the job can
 * unmount and the polling continues. When admin returns to the same page,
 * the progress bar restores from context state.
 *
 * On mount, restores any in-progress jobs from the backend so a page
 * refresh doesn't lose active progress bars.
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

  const startJob = useCallback((pageId, jobId, totalItems = 0, pageName = "", initialProgress = null) => {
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
        progress: initialProgress ?? {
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

  // On mount: restore any active jobs from the backend so a browser refresh
  // doesn't lose progress bars that are still running.
  useEffect(() => {
    fetchActiveAdminJobs()
      .then((activeJobs) => {
        if (!activeJobs.length) return;
        logInfo("[ApprovalJobContext] Restoring active jobs after refresh", { count: activeJobs.length });
        activeJobs.forEach((job) => {
          const pageId = job.page_id;
          const jobId  = job.job_id;
          if (!pageId || !jobId) return;

          // Seed the bar with current progress from the API — no flash to 0%
          const initialProgress = {
            total_items:      job.total_items,
            processed_items:  job.processed_items,
            failed_items:     job.failed_items,
            progress_percent: job.progress_percent,
            items_progress:   job.items_progress ?? [],
            error_message:    job.error_message ?? null,
          };

          startJob(pageId, jobId, job.total_items, "", initialProgress);
        });
      })
      .catch(() => {
        // Not an admin session or network error — silently ignore
      });
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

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
