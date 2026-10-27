import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchDeletionRequests, approveDeletionRequest, rejectDeletionRequest } from "../../api";

const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";
const dateText = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const BADGE = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  rejected: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

// Admin → Deletion requests: Page owners who asked to delete their own account. Approving unlocks the
// owner's delete button for 7 days; rejecting can carry a short note the owner sees.
export default function DeletionRequests() {
  useAuthGuard();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin-deletion-requests"], queryFn: fetchDeletionRequests, refetchInterval: 60_000 });
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const items = list.data?.items || [];

  async function decide(fn, done) {
    setBusy(true); setError(null); setNotice(null);
    try {
      await fn();
      setNotice(done); setRejecting(null); setNote("");
      qc.invalidateQueries({ queryKey: ["admin-deletion-requests"] });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Deletion requests</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Page owners ask here to delete their own account. Approve to let the owner delete it (valid 7 days), or reject with a short reason.
            Review each request within 2 business days; the policy promises 30 days at most.
          </p>
        </div>
        <SuccessAlert message={notice} />
        <ErrorAlert message={error || (list.error && list.error.message)} />

        <section className={`${card} p-4 sm:p-5`}>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">
            Requests <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400" data-testid="pending-count">{list.data?.pending ?? 0} pending</span>
          </h2>
          {list.isLoading ? (
            <div className="mt-3 space-y-2">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
          ) : items.length === 0 ? (
            <p className="mt-4 py-6 text-center text-xs font-bold text-slate-400" data-testid="no-requests">No deletion requests.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {items.map((r) => (
                <li key={r.id} className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800" data-testid="request-row">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{r.page_name}</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Requested {dateText(r.requested_at)}
                        {r.status === "approved" && r.expires_at ? ` · approved, valid until ${dateText(r.expires_at)}` : ""}
                        {r.status === "rejected" && r.note ? ` · “${r.note}”` : ""}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${BADGE[r.status] || BADGE.rejected}`}>{r.status}</span>
                  </div>
                  {r.status === "pending" && (
                    <div className="mt-3 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={busy} data-testid="approve"
                          onClick={() => decide(() => approveDeletionRequest(r.id), "Approved. The owner can delete the account for 7 days.")}
                          className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50">
                          Approve
                        </button>
                        <button type="button" disabled={busy} data-testid="reject-open"
                          onClick={() => { setRejecting(rejecting === r.id ? null : r.id); setNote(""); }}
                          className="h-9 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                          Reject
                        </button>
                      </div>
                      {rejecting === r.id && (
                        <div className="flex flex-wrap gap-2">
                          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Reason the owner will see (optional)"
                            className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white" data-testid="reject-note" />
                          <button type="button" disabled={busy} data-testid="reject-confirm"
                            onClick={() => decide(() => rejectDeletionRequest(r.id, note), "Request rejected.")}
                            className="h-9 rounded-xl bg-rose-600 px-3.5 text-xs font-extrabold text-white hover:bg-rose-700 disabled:opacity-50">
                            Confirm reject
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  );
}
