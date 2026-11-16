import { card, dateTime, ghostBtn } from "../../ManagerPanel/ui";
import { statusOf } from "./statusMeta";

// The problems the AI API had, grouped (one row per kind of problem, with how many times).
export default function ErrorsPanel({ d }) {
  return (
    <div className={`${card} p-4 sm:p-6`}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Recent problems</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Kept for 14 days. A crash that repeats is one line with a count.</p>
        </div>
        <button type="button" disabled={!d.errors.length || !!d.busyId} onClick={d.clearErrors} className={ghostBtn} data-testid="ai-errors-clear">Clear</button>
      </div>
      {d.errors.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400" data-testid="no-ai-errors">No problems recorded.</p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {d.errors.map((e) => {
            const st = statusOf(e.kind);
            return (
              <li key={e.id} className="py-3 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4" data-testid="ai-error-row">
                <span className={`self-start shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${st.tone}`}>{st.label}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{e.message}</p>
                  <p className="text-[11px] text-slate-500">
                    {e.key_label ? `Key: ${e.key_label} · ` : ""}{e.http_status ? `HTTP ${e.http_status} · ` : ""}first {dateTime(e.first_seen)} · last {dateTime(e.last_seen)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-black text-slate-700 dark:text-slate-300">×{e.count}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
