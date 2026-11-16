import { ago } from "../AdminPanel/AiApi/statusMeta";
import { dotClass, tagClass } from "../../components/notifications/meta";

export default function NotificationRow({ n, d }) {
  return (
    <li className={`flex items-start gap-3 px-3 py-3 sm:px-4 ${n.read ? "" : "bg-brand-50/40 dark:bg-brand-500/5"}`} data-testid="notification-row">
      <input type="checkbox" checked={d.selected.has(n.id)} onChange={() => d.toggle(n.id)} className="mt-1 h-4 w-4 shrink-0 accent-brand-600" aria-label="Select" data-testid="notification-select" />
      <button type="button" onClick={() => d.open(n)} className="min-w-0 flex-1 text-left" data-testid="notification-open">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass(n.severity)}`} title={n.severity} />
          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${tagClass(n.category)}`}>{n.label}</span>
          {n.resolved && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300" data-testid="resolved-badge">Resolved</span>}
          {n.occurrences > 1 && <span className="text-[11px] font-bold text-slate-500">×{n.occurrences}</span>}
          <span className="ml-auto text-[11px] text-slate-400">{ago(n.updated_at)}</span>
        </div>
        <p className={`mt-1 text-sm break-words ${n.read ? "font-medium text-slate-700 dark:text-slate-300" : "font-extrabold text-slate-900 dark:text-white"}`}>{n.title}</p>
        {n.body && <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{n.body}</p>}
      </button>
    </li>
  );
}
