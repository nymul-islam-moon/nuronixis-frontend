import { ghostBtn } from "../../ManagerPanel/ui";
import { ago, statusOf } from "./statusMeta";
import Toggle from "../../../components/Toggle";

// One key: on/off switch (at most one key is on; all may be off), name, hint, status with its short reason inline, and the row actions.
export default function KeyRow({ row, d }) {
  const st = statusOf(row.status);
  const busy = d.checkingId === row.id;      // only the Check button asks OpenAI
  return (
    <tr data-testid="ai-key-row" className={row.is_active ? "bg-brand-50/40 dark:bg-brand-500/5" : ""}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Toggle checked={row.is_active} disabled={!!d.busyId} testId="ai-key-toggle" label={`Use ${row.label}`}
            title={row.is_active ? "On: the system uses this key. Click to turn it off." : "Turn this key on (any other key turns off)"}
            onChange={() => (row.is_active ? d.deactivate(row) : d.activate(row))} />
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{row.is_active ? "On" : "Off"}</span>
        </div>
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
