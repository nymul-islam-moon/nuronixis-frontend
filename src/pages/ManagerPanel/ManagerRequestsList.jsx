import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { ConfirmModal } from "../../components/Modal";
import DataTable from "../../components/DataTable";
import { useServerTable } from "../../hooks/useServerTable";
import { fetchList, managerCancelRequest } from "../../api";
import { card, ghostBtn, Badge, KIND_LABEL, dateTime, requestSummary } from "./ui";

// Manager → My requests: what was sent for approval, and the answer.
export default function ManagerRequestsList() {
  const table = useServerTable({
    name: "manager-requests",
    fetcher: (params, opts) => fetchList("/api/manager/requests", params, opts),
    defaults: { sort: "created_at", order: "desc", filters: { status: "" } },
  });
  const [target, setTarget] = useState(null);      // the request about to be cancelled / deleted
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const items = table.rows;
  // A pending request is cancelled, a rejected one deleted; both remove it. An approved one stays as the record.
  async function removeTarget() {
    setBusy(true); setError(null);
    try {
      const r = await managerCancelRequest(target.id);
      setNotice(r.cancelled ? "Request cancelled." : "Request deleted.");
      setTarget(null);
      table.refresh();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const highlight = useSearchParams()[0].get("highlight");     // opened from a notification
  useEffect(() => {
    if (highlight) document.querySelector(`[data-request-id="${highlight}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlight, items.length]);
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">My Requests</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Subscriptions, top-ups and Page deletions wait here until they are approved.</p>
        </div>
        <SuccessAlert message={notice} />
        <DataTable
          table={table} title="Requests" searchPlaceholder="Search page or type…" rowKey={(r) => r.id}
          toolbar={(
            <select aria-label="Status" value={table.filters.status} onChange={(e) => table.setFilter("status", e.target.value)}
              className="h-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-3 text-xs font-medium text-slate-900 dark:text-white">
              <option value="">All</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
            </select>
          )}
          columns={[{ key: "request", header: "Request", render: (r) => (
            <div data-request-id={r.id} className={`rounded-xl border p-3.5 ${r.id === highlight ? "border-brand-500 ring-2 ring-brand-500/30" : "border-slate-200/80 dark:border-slate-800"}`} data-testid="request-row">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">{KIND_LABEL[r.kind] || r.kind} · {r.page_name}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{requestSummary(r)}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">Sent {dateTime(r.created_at)}{r.decided_at ? ` · decided ${dateTime(r.decided_at)}` : ""}</p>
                        {r.status === "rejected" && r.note && <p className="mt-1 text-xs italic text-slate-500">“{r.note}”</p>}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge value={r.status} />
                        {r.status !== "approved" && (
                          <button type="button" onClick={() => { setError(null); setTarget(r); }} className={ghostBtn}
                            data-testid={r.status === "pending" ? "cancel-request" : "delete-request"}>
                            {r.status === "pending" ? "Cancel request" : "Delete"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
          ) }]}
          empty={{ title: "You have not sent any request yet." }}
        />
      </div>
      <ConfirmModal
        isOpen={!!target}
        onClose={() => { if (!busy) setTarget(null); }}
        onConfirm={removeTarget}
        loading={busy}
        error={error}
        tone={target?.status === "pending" ? "warning" : "danger"}
        title={target?.status === "pending" ? "Cancel this request?" : "Delete this request?"}
        subtitle={target?.status === "pending" ? "The super admin will no longer see it" : "It is removed from your list"}
        confirmText={target?.status === "pending" ? "Cancel request" : "Delete"}
        loadingText="Removing…"
        message={target && (
          <>{KIND_LABEL[target.kind] || target.kind} for <strong className="text-slate-900 dark:text-white font-bold">{target.page_name}</strong> will be removed.
            {target.status === "pending" ? " You can send a new request for this Page afterwards." : ""}</>
        )}
      />
    </Layout>
  );
}
