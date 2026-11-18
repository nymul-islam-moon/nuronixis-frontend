import { ghostBtn } from "../../ManagerPanel/ui";
import { ago, statusOf } from "./statusMeta";

// One key: on/off switch (at most one key is on; all may be off), name, hint, status with its short reason inline, and the row actions.
export default function KeyRow({ row, d }) {
  const st = statusOf(row.status);
  const busy = d.checkingId === row.id;      // only the Check button asks OpenAI
  return (
    <tr data-testid="ai-key-row" className={row.is_active ? "bg-brand-50/40 dark:bg-brand-500/5" : ""}>
      <td className="px-4 py-3">
        <button type="button" role="switch" aria-checked={row.is_active} disabled={!!d.busyId}
          onClick={() => (row.is_active ? d.deactivate(row) : d.activate(row))}
          title={row.is_active ? "On: the system uses this key. Click to turn it off." : "Turn this key on (any other key turns off)"}
          className="inline-flex items-center gap-2 disabled:opacity-50" data-testid="ai-key-toggle">
          <span className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${row.is_active ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"}`}>
            <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${row.is_active ? "translate-x-4" : ""}`} />
          </span>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{row.is_active ? "On" : "Off"}</span>
        </button>
      </td>
      <td className="px-4 py-3">
        <p className="text-sm font-bold text-slate-900 dark:text-white">{row.label}</p>
        <p className="text-[11px] text-slate-500">OpenAI · <span className="font-mono">…{row.key_hint}</span></p>
      </td>
      <td className="px-4 py-3">
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${st.tone}`} data-testid="ai-key-status">
          {busy ? "Checking…" : st.label}
        </span>
        <p className="mt-1 max-w-xs text-[11px] text-slate-500 dark:text-slate-400" data-testid="ai-key-detail">
          {busy ? "Asking OpenAI…" : row.status_detail || "Press Check to test this key."}
          {!busy && row.last_checked_at ? ` Checked ${ago(row.last_checked_at)}.` : ""}
        </p>
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <button type="button" disabled={!!d.busyId} onClick={() => d.check(row)} className={`${ghostBtn} mr-2`} data-testid="ai-key-check">Check</button>
        <button type="button" disabled={!!d.busyId} onClick={() => { d.setError(null); d.setModal({ mode: "edit", row }); }} className={`${ghostBtn} mr-2`} data-testid="ai-key-edit">Edit</button>
        <button type="button" disabled={!!d.busyId || row.is_active} onClick={() => { d.setError(null); d.setModal({ mode: "delete", row }); }}
          title={row.is_active ? "Turn this key off first" : "Delete this key"} className={ghostBtn} data-testid="ai-key-delete">Delete</button>
      </td>
    </tr>
  );
}
