import { useState } from "react";
import Layout from "../components/Layout";
import { ErrorAlert } from "../components/Alert";
import { ConfirmModal } from "../components/Modal";
import { card, ghostBtn } from "./ManagerPanel/ui";
import { useNotificationsPage } from "../hooks/useNotificationsPage";
import Toolbar from "./Notifications/Toolbar";
import NotificationRow from "./Notifications/NotificationRow";
import DetailsModal from "./Notifications/DetailsModal";

// All notifications of the super admin or a manager: filters, details, bulk actions. 30 days of history.
export default function Notifications({ role }) {
  const d = useNotificationsPage(role);
  const [confirmClear, setConfirmClear] = useState(false);
  const from = d.total ? d.offset + 1 : 0;
  const to = Math.min(d.offset + d.pageSize, d.total);
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Notifications</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {d.unread} unread · Kept for 30 days. Solved problems stay here as Resolved.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={d.busy || !d.unread} onClick={d.markAllRead} className={ghostBtn} data-testid="page-read-all">Mark all read</button>
            <button type="button" disabled={d.busy || !d.total} onClick={() => setConfirmClear(true)} className={ghostBtn} data-testid="page-clear-all">Clear all</button>
          </div>
        </div>

        <ErrorAlert message={d.error || d.loadError} />
        <div className={`${card} p-4 sm:p-5`}><Toolbar d={d} /></div>

        <div className={`${card} overflow-hidden`}>
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-3 py-2.5 sm:px-4 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={d.allOnPage} onChange={d.toggleAll} className="h-4 w-4 accent-brand-600" data-testid="select-all" />
              {d.selected.size ? `${d.selected.size} selected` : "Select all"}
            </label>
            {d.selected.size > 0 && (
              <>
                <button type="button" disabled={d.busy || d.selectionBusy} onClick={d.markSelectedRead} className={ghostBtn} data-testid="bulk-read">Mark read</button>
                <button type="button" disabled={d.busy || d.selectionBusy} onClick={d.deleteSelected} className={ghostBtn} data-testid="bulk-delete">Delete</button>
              </>
            )}
            <span className="ml-auto text-xs text-slate-500" data-testid="page-range">{from}–{to} of {d.total}</span>
          </div>
          {d.loading ? <div className="py-12 text-center text-sm text-slate-400">Loading…</div>
            : d.items.length === 0 ? <div className="py-12 text-center text-sm font-bold text-slate-400" data-testid="no-results">No notifications here.</div>
            : <ul className="divide-y divide-slate-200 dark:divide-slate-800">{d.items.map((n) => <NotificationRow key={n.id} n={n} d={d} />)}</ul>}
          {d.total > d.pageSize && (
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-2.5 dark:border-slate-800">
              <button type="button" disabled={d.offset === 0} onClick={() => d.setOffset(Math.max(0, d.offset - d.pageSize))} className={ghostBtn} data-testid="page-prev">Previous</button>
              <button type="button" disabled={to >= d.total} onClick={() => d.setOffset(d.offset + d.pageSize)} className={ghostBtn} data-testid="page-next">Next</button>
            </div>
          )}
        </div>
      </div>

      <DetailsModal d={d} />
      <ConfirmModal
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => { await d.clearAll(); setConfirmClear(false); }}
        loading={d.busy}
        title="Clear all notifications?"
        subtitle="The history is deleted too"
        confirmText="Clear all"
        loadingText="Clearing…"
        message="Every notification on this page is deleted, open and resolved."
      />
    </Layout>
  );
}
