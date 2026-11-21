import { Link } from "react-router-dom";
import { ago } from "../../pages/AdminPanel/AiApi/statusMeta";
import { dotClass, pageFor, tagClass } from "./meta";

// The small bell panel: the newest unread notifications, Show / Delete on each, Mark all read and View all.
export default function BellList({ bell, role, onShow, onClose }) {
  const all = (
    <Link to={pageFor(role)} onClick={onClose} className="rounded-lg px-2 py-1 text-xs font-bold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10" data-testid="notification-view-all">
      View all
    </Link>
  );
  if (bell.loading) return <div className="flex flex-1 items-center justify-center text-sm text-gray-400">Loading…</div>;
  if (bell.items.length === 0) {
    return (
      <>
        <div className="flex flex-1 items-center justify-center text-sm text-gray-400 dark:text-gray-500" data-testid="no-notifications">No new notifications</div>
        <div className="flex justify-center pt-2">{all}</div>
      </>
    );
  }
  return (
    <>
      <ul className="flex-1 space-y-2 overflow-y-auto pr-1">
        {bell.items.map((n) => (
          <li key={n.id} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800" data-testid="notification-item">
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${dotClass(n.severity)}`} />
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${tagClass(n.category)}`} data-testid="notification-label">{n.label}</span>
              </span>
              <span className="text-[11px] text-gray-400">{n.occurrences > 1 ? `×${n.occurrences} · ` : ""}{ago(n.updated_at)}</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-gray-800 dark:text-white break-words">{n.title}</p>
            {n.body && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 break-words line-clamp-2">{n.body}</p>}
            <div className="mt-2 flex items-center justify-end gap-2">
              <button type="button" disabled={bell.isDeleting(n.id)} onClick={() => onShow(n)} className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-bold text-white hover:bg-brand-500 disabled:opacity-50" data-testid="notification-show">Show</button>
              <button type="button" disabled={bell.isBusy(n.id)} onClick={() => bell.remove(n.id).catch(() => {})} className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700" data-testid="notification-delete">{bell.isDeleting(n.id) ? "Deleting…" : "Delete"}</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between">
        <button type="button" disabled={bell.busy} onClick={() => bell.markAllRead().catch(() => {})} className="rounded-lg px-2 py-1 text-xs font-bold text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800" data-testid="notification-read-all">Mark all read</button>
        {all}
      </div>
    </>
  );
}
