import DataTable from "../../../components/DataTable";
import { dateTime, ghostBtn } from "../../ManagerPanel/ui";
import { statusOf } from "./statusMeta";

const COLUMNS = [
  { key: "kind", header: "Problem", sort: "kind", firstOrder: "asc",
    render: (e) => <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusOf(e.kind).tone}`}>{statusOf(e.kind).label}</span> },
  { key: "message", header: "Details",
    render: (e) => (
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{e.message}</p>
        <p className="text-[11px] text-slate-500">{e.key_label ? `Key: ${e.key_label}` : ""}{e.key_label && e.http_status ? " · " : ""}{e.http_status ? `HTTP ${e.http_status}` : ""}</p>
      </div>
    ) },
  { key: "count", header: "Times", sort: "count", firstOrder: "desc", render: (e) => <span className="text-xs font-black text-slate-700 dark:text-slate-300">×{e.count}</span> },
  { key: "first_seen", header: "First seen", sort: "first_seen", firstOrder: "desc", className: "whitespace-nowrap text-xs", render: (e) => dateTime(e.first_seen) },
  { key: "last_seen", header: "Last seen", sort: "last_seen", firstOrder: "desc", className: "whitespace-nowrap text-xs", render: (e) => dateTime(e.last_seen) },
];

// The problems the AI API had, grouped (one row per kind of problem, with how many times), one page at a time.
export default function ErrorsPanel({ d }) {
  const table = d.errorsTable;
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">Kept for 14 days. A crash that repeats is one line with a count.</p>
      <DataTable
        table={table} columns={COLUMNS} title="Recent problems" searchPlaceholder="Search problems…"
        toolbar={<button type="button" disabled={!table.total || !!d.busyId} onClick={d.clearErrors} className={ghostBtn} data-testid="ai-errors-clear">Clear</button>}
        empty={{ title: "No problems recorded", body: "Nothing has gone wrong with the AI API in the last 14 days." }}
      />
    </div>
  );
}
