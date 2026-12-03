import { useState } from "react";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import DataTable from "../../components/DataTable";
import { useServerTable } from "../../hooks/useServerTable";
import { fetchList, approveDeletionRequest, rejectDeletionRequest } from "../../api";
import { card } from "../../lib/uiClasses";

const dateText = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const BADGE = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  rejected: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

// Admin → Deletion requests: Page owners who asked to delete their own account. Approving unlocks the
// owner's delete button for 7 days; rejecting can carry a short note the owner sees.
export default function DeletionRequests() {
  const table = useServerTable({
    name: "admin-deletion-requests",
    fetcher: (params, opts) => fetchList("/api/admin/deletion-requests", params, opts),
    defaults: { sort: "requested_at", order: "desc", filters: { status: "" } },
  });
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  async function decide(fn, done) {
    setBusy(true); setError(null); setNotice(null);
    try {
      await fn();
      setNotice(done); setRejecting(null); setNote("");
      table.refresh();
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
        <ErrorAlert message={error} />

        <DataTable
          table={table} title="Requests" searchPlaceholder="Search page…" rowKey={(r) => r.id}
          toolbar={(
            <>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400" data-testid="pending-count">{table.meta.pending ?? 0} pending</span>
              <select aria-label="Status" value={table.filters.status} onChange={(e) => table.setFilter("status", e.target.value)}
                className="h-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-3 text-xs font-medium text-slate-900 dark:text-white">
                <option value="">All</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
              </select>
            </>
          )}
          columns={[{ key: "request", header: "Request", render: (r) => (
            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800" data-testid="request-row">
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
                </div>
          ) }]}
          empty={{ title: "No deletion requests." }}
        />
      </div>
    </Layout>
  );
}
