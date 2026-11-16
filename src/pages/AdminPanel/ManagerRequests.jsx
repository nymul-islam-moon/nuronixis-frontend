import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchManagerRequests, approveManagerRequest, rejectManagerRequest } from "../../api";
import { card, Badge, KIND_LABEL, dateTime, requestSummary } from "../ManagerPanel/ui";

// Admin → Manager requests: what managers ask for. Check the payment outside the app, then approve.
export default function ManagerRequests() {
  const qc = useQueryClient();
  const highlight = useSearchParams()[0].get("highlight");     // opened from a notification
  const [filter, setFilter] = useState("pending");
  const list = useQuery({ queryKey: ["admin-manager-requests", filter], queryFn: () => fetchManagerRequests(filter), refetchInterval: 60_000, refetchOnMount: "always" });
  useAuthGuard(list.error);
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const items = list.data?.items || [];
  useEffect(() => {
    if (highlight) document.querySelector(`[data-request-id="${highlight}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlight, items.length]);

  async function decide(fn, done) {
    setBusy(true); setError(null); setNotice(null);
    try {
      await fn(); setNotice(done); setRejecting(null); setNote("");
      qc.invalidateQueries({ queryKey: ["admin-manager-requests"] });
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Manager requests</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Approving a plan or a top-up applies it to the Page right away. Approving a deletion deletes the Page and all its data for good.</p>
        </div>
        <SuccessAlert message={notice} />
        <ErrorAlert message={error || (list.error && list.error.message)} />
        <div className="flex gap-2">
          {[["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["", "All"]].map(([v, l]) => (
            <button key={l} type="button" onClick={() => setFilter(v)} data-testid={`filter-${v || "all"}`}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${filter === v ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"}`}>{l}</button>
          ))}
        </div>
        <div className={`${card} p-4 sm:p-5`}>
          {list.isLoading ? <div className="py-10 text-center text-sm text-slate-400">Loading…</div>
            : items.length === 0 ? <div className="py-10 text-center text-sm font-bold text-slate-400" data-testid="no-requests">Nothing here.</div>
            : (
              <ul className="space-y-3">
                {items.map((r) => (
                  <li key={r.id} data-request-id={r.id} className={`rounded-xl border p-3.5 ${r.id === highlight ? "border-brand-500 ring-2 ring-brand-500/30" : "border-slate-200/80 dark:border-slate-800"}`} data-testid="request-row">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">{KIND_LABEL[r.kind] || r.kind} · {r.page_name}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">By {r.manager_name} · {dateTime(r.created_at)}</p>
                        <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 break-words">{requestSummary(r)}</p>
                        {r.kind !== "page_delete" && r.data?.note && <p className="mt-0.5 text-xs italic text-slate-500">“{r.data.note}”</p>}
                        {r.status === "rejected" && r.note && <p className="mt-1 text-xs italic text-slate-500">Rejected: “{r.note}”</p>}
                      </div>
                      <Badge value={r.status} />
                    </div>
                    {r.status === "pending" && (
                      <div className="mt-3 space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <button type="button" disabled={busy} data-testid="approve"
                            onClick={() => decide(() => approveManagerRequest(r.id), r.kind === "page_delete" ? "Approved. The Page was deleted." : "Approved and applied.")}
                            className={`h-9 rounded-xl px-3.5 text-xs font-extrabold text-white disabled:opacity-50 ${r.kind === "page_delete" ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
                            {r.kind === "page_delete" ? "Approve and delete" : "Approve"}
                          </button>
                          <button type="button" disabled={busy} data-testid="reject-open" onClick={() => { setRejecting(rejecting === r.id ? null : r.id); setNote(""); }}
                            className="h-9 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Reject</button>
                        </div>
                        {rejecting === r.id && (
                          <div className="flex flex-wrap gap-2">
                            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Reason the manager will see (optional)" data-testid="reject-note"
                              className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                            <button type="button" disabled={busy} data-testid="reject-confirm" onClick={() => decide(() => rejectManagerRequest(r.id, note), "Request rejected.")}
                              className="h-9 rounded-xl bg-rose-600 px-3.5 text-xs font-extrabold text-white hover:bg-rose-700 disabled:opacity-50">Confirm reject</button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>
    </Layout>
  );
}
