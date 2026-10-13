import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { dismissOpsError, fetchOpsError, fetchOpsErrors } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import KebabMenu from "../../../components/KebabMenu";
import ViewModal from "../../../components/ViewModal";
import { ConfirmModal } from "../../../components/Modal";
import { Card, Skeleton, btnGhost, fmtAgo, fmtTime, inputCls } from "./ui";

const SOURCE_STYLE = {
  backend: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  worker: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  frontend: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400",
};

export default function ErrorsTab({ onShowLogs }) {
  const qc = useQueryClient();
  const [source, setSource] = useState("");
  const [hours, setHours] = useState(168);
  const [viewId, setViewId] = useState(null);
  const [dismiss, setDismiss] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const list = useQuery({
    queryKey: ["ops_errors", source, hours],
    queryFn: () => fetchOpsErrors({ source, hours }),
    refetchInterval: 30_000,
  });
  const detail = useQuery({
    queryKey: ["ops_error", viewId],
    queryFn: () => fetchOpsError(viewId),
    enabled: !!viewId,
  });
  useAuthGuard(list.error || detail.error);

  async function confirmDismiss() {
    setBusy(true); setActionError(null);
    try {
      await dismissOpsError(dismiss.id);
      setDismiss(null);
      qc.invalidateQueries({ queryKey: ["ops_errors"] });
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const items = list.data?.items || [];
  const d = detail.data;

  return (
    <Card
      title="Errors"
      subtitle="Every distinct error once, with how often it happened. Repeats only raise the count. Kept for 7 days."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Source" className={inputCls} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">All sources</option>
            <option value="backend">Backend</option>
            <option value="worker">Worker</option>
            <option value="frontend">Browser</option>
          </select>
          <select aria-label="Period" className={inputCls} value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            <option value={1}>Last hour</option>
            <option value={24}>Last 24 hours</option>
            <option value={168}>Last 7 days</option>
          </select>
          <button className={btnGhost} onClick={() => list.refetch()} disabled={list.isFetching}>Refresh</button>
        </div>
      }
    >
      {list.isLoading ? <Skeleton rows={4} /> : list.error ? (
        <p className="text-sm text-rose-600">{list.error.message}</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">No errors in this period. 🎉</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left">
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Error</th>
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Source</th>
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400 text-right">Count</th>
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Last seen</th>
                <th className="px-3 py-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((e) => (
                <tr key={e.id} className="align-top hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-3 py-2">
                    <p className="font-bold text-slate-800 dark:text-slate-200">{e.error_type}</p>
                    <p className="line-clamp-2 break-all text-slate-500 dark:text-slate-400">{e.message}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className={`rounded px-1.5 py-0.5 font-bold ${SOURCE_STYLE[e.source] || SOURCE_STYLE.backend}`}>{e.source}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-black text-slate-900 dark:text-white">{e.count}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-500 dark:text-slate-400">{fmtAgo(e.last_seen)}</td>
                  <td className="px-3 py-2">
                    <KebabMenu items={[
                      { label: "View", onClick: () => setViewId(e.id) },
                      { label: "Show request logs", onClick: () => onShowLogs(e.last_request_id), disabled: !e.last_request_id },
                      "divider",
                      { label: "Dismiss", danger: true, onClick: () => { setActionError(null); setDismiss(e); } },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
    </Card>
  );
}
