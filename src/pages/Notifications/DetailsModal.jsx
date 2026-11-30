import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, dangerBtn, ghostBtn, primaryBtn, dateTime } from "../ManagerPanel/ui";
import { dotClass, notificationText, severityLabel, tagClass } from "../../components/notifications/meta";
import { copyText } from "../../utils/copyText";

// Everything about one notification: also the place to read the kinds that have no panel of their own.
export default function DetailsModal({ d }) {
  const navigate = useNavigate();
  const [copiedId, setCopiedId] = useState(null);
  const n = d.openItem;
  if (!n) return null;
  const copy = async () => {
    if (await copyText(notificationText(n, dateTime))) {
      setCopiedId(n.id);
      setTimeout(() => setCopiedId((id) => (id === n.id ? null : id)), 2000);
    }
  };
  const facts = Object.entries(n.details || {}).filter(([, v]) => v !== null && v !== "");
  return (
    <Modal title={n.label} onClose={d.close} footer={
      <>
        <button type="button" disabled={d.isBusy(n.id)} onClick={() => d.remove(n.id)} className={dangerBtn} data-testid="details-delete">{d.isDeleting(n.id) ? "Deleting…" : "Delete"}</button>
        <button type="button" onClick={copy} className={ghostBtn} data-testid="details-copy">{copiedId === n.id ? "Copied ✓" : "Copy"}</button>
        <button type="button" onClick={d.close} className={ghostBtn}>Close</button>
        {n.link && <button type="button" onClick={() => { d.close(); navigate(n.link); }} className={primaryBtn} data-testid="details-open">Open</button>}
      </>
    }>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${dotClass(n.severity)}`} />
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{severityLabel(n.severity)}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${tagClass(n.category)}`}>{n.category}</span>
        {n.resolved && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Resolved</span>}
      </div>
      <div>
        <p className="text-sm font-extrabold text-slate-900 dark:text-white break-words" data-testid="details-title">{n.title}</p>
        {n.body && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 break-words">{n.body}</p>}
      </div>
      <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800" data-testid="details-facts">
        {n.page_name && <Fact k="Page" v={n.page_name} />}
        {facts.map(([k, v]) => <Fact key={k} k={k} v={String(v)} />)}
        <Fact k="First seen" v={dateTime(n.created_at)} />
        <Fact k="Last seen" v={dateTime(n.updated_at)} />
        {n.occurrences > 1 && <Fact k="Times" v={String(n.occurrences)} />}
        {n.resolved && <Fact k="Resolved" v={dateTime(n.resolved_at)} />}
      </dl>
    </Modal>
  );
}

function Fact({ k, v }) {
  return (
    <div className="flex items-start justify-between gap-4 px-3 py-2">
      <dt className="shrink-0 font-bold text-slate-500 dark:text-slate-400">{k}</dt>
      <dd className="text-right font-medium text-slate-800 dark:text-slate-200 break-words">{v}</dd>
    </div>
  );
}
