import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { deleteAdminJob, fetchActiveAdminJobs, streamAdminJobProgress } from "../api";
import { logError, logInfo } from "../logger";

const ApprovalJobContext = createContext(null);

/**
 * Global context that tracks all in-flight approval jobs per page.
 *
 * State shape:
 *   jobs = { [pageId]: Job[] }   // key absent when no jobs — preserves truthy checks
 *   Job  = { jobId, pageName, status, progress, error, startedAt }
 *   status: "processing" | "completed" | "failed"
 *
 * Concurrent approvals APPEND to the array; each has its own SSE stream.
 * The aggregate progress bar sums across all jobs for a page and displays
 * a single unified bar. Jobs auto-dismiss 30s after ALL jobs on the page
 * finish (not on individual completion) so the aggregate stays coherent.
 *
 * On mount, restores any in-progress jobs from the backend so a browser
 * refresh doesn't lose active progress bars.
 */
export function ApprovalJobProvider({ children }) {
  const [jobs, setJobs] = useState({});      // { pageId: Job[] }
  const stopFns = useRef({});                // { jobId: stopStreamFn }

  const _setJob = useCallback((pageId, jobId, patch) => {
    setJobs((prev) => {
      const list = prev[pageId] || [];
      return {
        ...prev,
        [pageId]: list.map((j) => (j.jobId === jobId ? { ...j, ...patch } : j)),
      };
    });
  }, []);

  const dismissJob = useCallback((pageId, jobId) => {
    logInfo("[ApprovalJobContext] Dismissing job", { pageId, jobId });
    if (stopFns.current[jobId]) {
      stopFns.current[jobId]();
      delete stopFns.current[jobId];
    }
    setJobs((prev) => {
      const remaining = (prev[pageId] || []).filter((j) => j.jobId !== jobId);
      const next = { ...prev };
      if (remaining.length === 0) delete next[pageId];
      else next[pageId] = remaining;
      return next;
    });
    if (jobId) deleteAdminJob(jobId).catch(() => {});
  }, []);

  const dismissAllJobs = useCallback((pageId) => {
    logInfo("[ApprovalJobContext] Dismissing all jobs for page", { pageId });
    setJobs((prev) => {
      const list = prev[pageId] || [];
      list.forEach((j) => {
        if (stopFns.current[j.jobId]) {
          stopFns.current[j.jobId]();
          delete stopFns.current[j.jobId];
        }
        deleteAdminJob(j.jobId).catch(() => {});
      });
      const next = { ...prev };
      delete next[pageId];
      return next;
    });
  }, []);

  const startJob = useCallback((pageId, jobId, totalItems = 0, pageName = "", initialProgress = null) => {
    logInfo("[ApprovalJobContext] Starting job", { pageId, jobId, totalItems });

    // Append — do NOT stop any other stream for this page. Concurrent jobs coexist.
    const newJob = {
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
    };

    setJobs((prev) => {
      const list = prev[pageId] || [];
      // Guard against duplicate startJob for the same jobId (e.g., restore-on-refresh
      // racing with an in-flight startJob call from an approve click).
      if (list.some((j) => j.jobId === jobId)) return prev;
      return { ...prev, [pageId]: [...list, newJob] };
    });

    const stop = streamAdminJobProgress(
      jobId,
      (data) => {
        _setJob(pageId, jobId, { progress: data });
      },
      (data) => {
        const finalStatus = data.final_status || data.status;
        const succeeded = finalStatus === "completed";
        logInfo("[ApprovalJobContext] Job done", { pageId, jobId, finalStatus });
        _setJob(pageId, jobId, {
          status: succeeded ? "completed" : "failed",
          progress: data,
          error: succeeded ? null : (data.error_message || "Job failed"),
        });
        delete stopFns.current[jobId];
        // Schedule a page-level dismiss check 30s from now.
        // Only dismisses when ALL jobs on the page are done at fire time —
        // if the admin approves more while we're waiting, the check no-ops.
        setTimeout(() => {
          setJobs((prev) => {
            const list = prev[pageId] || [];
            if (list.length === 0) return prev;
            const allDone = list.every((j) => j.status !== "processing");
            if (!allDone) return prev;
            list.forEach((j) => {
              if (stopFns.current[j.jobId]) {
                stopFns.current[j.jobId]();
                delete stopFns.current[j.jobId];
              }
              deleteAdminJob(j.jobId).catch(() => {});
            });
            const next = { ...prev };
            delete next[pageId];
            return next;
          });
        }, 30_000);
      },
      (err) => {
        logError("[ApprovalJobContext] Stream error", { pageId, jobId, error: String(err) });
        _setJob(pageId, jobId, {
          status: "failed",
          error: String(err),
        });
        delete stopFns.current[jobId];
      },
    );

    stopFns.current[jobId] = stop;
  }, [_setJob]);

  const getJobs = useCallback((pageId) => jobs[pageId] ?? [], [jobs]);

  // On mount: restore any active jobs from the backend so a browser refresh
  // doesn't lose progress bars that are still running.
  // Only runs in admin sessions — page-owner sessions have no admin token and
  // would just get a 401 that pollutes the browser console.
  useEffect(() => {
    if (!localStorage.getItem("admin_token")) return;
    fetchActiveAdminJobs()
      .then((activeJobs) => {
        if (!activeJobs.length) return;
        logInfo("[ApprovalJobContext] Restoring active jobs after refresh", { count: activeJobs.length });
        activeJobs.forEach((job) => {
          const pageId = job.page_id;
          const jobId  = job.job_id;
          if (!pageId || !jobId) return;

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
    <ApprovalJobContext.Provider value={{ jobs, startJob, dismissJob, dismissAllJobs, getJobs }}>
      {children}
    </ApprovalJobContext.Provider>
  );
}

export function useApprovalJobs() {
  const ctx = useContext(ApprovalJobContext);
  if (!ctx) throw new Error("useApprovalJobs must be used inside <ApprovalJobProvider>");
  return ctx;
}
