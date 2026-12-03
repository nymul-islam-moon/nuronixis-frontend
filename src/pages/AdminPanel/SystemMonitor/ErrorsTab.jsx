import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { dismissOpsError, fetchOpsError, fetchList } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { useServerTable } from "../../../hooks/useServerTable";
import DataTable from "../../../components/DataTable";
import KebabMenu from "../../../components/KebabMenu";
import ViewModal from "../../../components/ViewModal";
import { ConfirmModal } from "../../../components/Modal";
import { btnGhost, fmtAgo, fmtTime, inputCls } from "./ui";

const SOURCE_STYLE = {
  backend: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  worker: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  frontend: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400",
};

export default function ErrorsTab({ onShowLogs }) {
  const table = useServerTable({
    name: "ops-errors",
    fetcher: (params, opts) => fetchList("/api/ops/errors", params, opts),
    defaults: { sort: "last_seen", order: "desc", filters: { source: "", hours: "168" } },
    urlSync: false,
  });
  const [viewId, setViewId] = useState(null);
  const [dismiss, setDismiss] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const detail = useQuery({
    queryKey: ["ops_error", viewId],
    queryFn: () => fetchOpsError(viewId),
    enabled: !!viewId,
  });
  useAuthGuard(detail.error);

  async function confirmDismiss() {
    setBusy(true); setActionError(null);
    try {
      await dismissOpsError(dismiss.id);
      setDismiss(null);
      table.refresh();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const d = detail.data;

  const columns = [
    { key: "error", header: "Error", render: (e) => (
      <div className="text-xs">
        <p className="font-bold text-slate-800 dark:text-slate-200">{e.error_type}</p>
        <p className="line-clamp-2 break-all text-slate-500 dark:text-slate-400">{e.message}</p>
      </div>
    ) },
    { key: "source", header: "Source", render: (e) => (
      <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${SOURCE_STYLE[e.source] || SOURCE_STYLE.backend}`}>{e.source}</span>
    ) },
    { key: "count", header: "Count", sort: "count", headClassName: "text-right", className: "text-right", render: (e) => <span className="font-black text-slate-900 dark:text-white">{e.count}</span> },
    { key: "last", header: "Last seen", sort: "last_seen", render: (e) => <span className="text-xs text-slate-500 dark:text-slate-400">{fmtAgo(e.last_seen)}</span> },
    { key: "actions", header: "", render: (e) => (
      <KebabMenu items={[
        { label: "View", onClick: () => setViewId(e.id) },
        { label: "Show request logs", onClick: () => onShowLogs(e.last_request_id), disabled: !e.last_request_id },
        "divider",
        { label: "Dismiss", danger: true, onClick: () => { setActionError(null); setDismiss(e); } },
      ]} />
    ) },
  ];

  return (
    <>
      <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Every distinct error once, with how often it happened. Repeats only raise the count. Kept for 7 days.</p>
      <DataTable
        table={table} columns={columns} title="Errors" searchPlaceholder="Search type, message, location…"
        empty={{ icon: "🎉", title: "No errors in this period." }}
        toolbar={(
          <>
            <select aria-label="Source" className={inputCls} value={table.filters.source} onChange={(e) => table.setFilter("source", e.target.value)}>
              <option value="">All sources</option>
              <option value="backend">Backend</option>
              <option value="worker">Worker</option>
              <option value="frontend">Browser</option>
            </select>
            <select aria-label="Period" className={inputCls} value={table.filters.hours} onChange={(e) => table.setFilter("hours", e.target.value)}>
              <option value="1">Last hour</option>
              <option value="24">Last 24 hours</option>
              <option value="168">Last 7 days</option>
            </select>
            <button className={btnGhost} onClick={table.refresh} disabled={table.isRefreshing}>Refresh</button>
          </>
        )}
      />

      {viewId && (
        <ViewModal
          title={d ? d.error_type : "Loading…"}
          subtitle={d?.location}
          onClose={() => setViewId(null)}
          fields={d ? [
            { label: "Message", value: <span className="break-all">{d.message}</span> },
            { label: "Source", value: d.source },
            { label: "Count", value: d.count },
            { label: "First seen", value: fmtTime(d.first_seen) },
            { label: "Last seen", value: fmtTime(d.last_seen) },
            { label: "Last request", value: d.last_request_id ? (
              <button className="font-mono text-xs text-brand-600 hover:underline" onClick={() => { setViewId(null); onShowLogs(d.last_request_id); }}>
                {d.last_request_id} — show logs
              </button>) : null },
          ] : []}
        >
          {d?.traceback && (
            <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-200">{d.traceback}</pre>
          )}
        </ViewModal>
      )}

      <ConfirmModal
        isOpen={!!dismiss}
        onClose={() => setDismiss(null)}
        onConfirm={confirmDismiss}
        title="Dismiss this error?"
        subtitle="It comes back if it happens again"
        message={dismiss ? `${dismiss.error_type}: ${dismiss.message}` : ""}
        confirmText="Dismiss"
        loadingText="Dismissing…"
        tone="warning"
        loading={busy}
        error={actionError}
      />
    </>
  );
}
