import { card } from "../../ManagerPanel/ui";
import KeyRow from "./KeyRow";

export default function KeysTable({ d }) {
  return (
    <div className={`${card} p-4 sm:p-6`}>
      {d.loading ? <div className="py-10 text-center text-sm text-slate-400">Loading…</div>
        : d.keys.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400" data-testid="no-ai-keys">
            No AI API key yet. Add the OpenAI key, press Check, then choose it as Active. Until then the bot cannot use AI.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <tr>{["Use", "Key", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {d.keys.map((row) => <KeyRow key={row.id} row={row} d={d} />)}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}
