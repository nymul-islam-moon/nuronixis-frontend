import { ago } from "../pages/AdminPanel/AiApi/statusMeta";

// A tag colour per kind, so the list reads at a glance.
const TAG = {
  request_subscription_assign: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300",
  request_subscription_topup: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  request_page_delete: "bg-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300",
  decision_approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  decision_rejected: "bg-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300",
};
const DEFAULT_TAG = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";

// The inside of the Notifications panel (super admin and manager): one card per notification with Show and Delete.
export default function NotificationList({ bell, onShow }) {
  if (bell.loading) return <div className="flex flex-1 items-center justify-center text-sm text-gray-400">Loading…</div>;
  if (bell.items.length === 0) {
    return <div className="flex flex-1 items-center justify-center text-sm text-gray-400 dark:text-gray-500" data-testid="no-notifications">No new notifications</div>;
  }
  return (
    <>
      <ul className="flex-1 space-y-2 overflow-y-auto pr-1">
        {bell.items.map((n) => (
          <li key={n.id} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800" data-testid="notification-item">
            <div className="flex items-start justify-between gap-2">
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${TAG[n.kind] || DEFAULT_TAG}`} data-testid="notification-label">{n.label}</span>
              <span className="text-[11px] text-gray-400">{ago(n.created_at)}</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-gray-800 dark:text-white break-words">{n.title}</p>
            {n.body && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 break-words">{n.body}</p>}
            <div className="mt-2 flex items-center justify-end gap-2">
              <button type="button" onClick={() => onShow(n)} className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-bold text-white hover:bg-brand-500" data-testid="notification-show">Show</button>
              <button type="button" disabled={bell.busy} onClick={() => bell.remove(n.id)} className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700" data-testid="notification-delete">Delete</button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" disabled={bell.busy} onClick={bell.clear} className="mt-2 w-full rounded-lg py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800" data-testid="notification-clear">Clear all</button>
    </>
  );
}
