import DataTable from "../../../components/DataTable";
import { dateTime, ghostBtn } from "../../ManagerPanel/ui";
import { statusOf } from "./statusMeta";

// The problems the AI API had, grouped (one row per kind of problem, with how many times), a page at a time.
export default function ErrorsPanel({ d }) {
  const columns = [
    { key: "kind", header: "Kind", sort: "kind", firstOrder: "asc", render: (e) => {
      const st = statusOf(e.kind);
      return <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${st.tone}`}>{st.label}</span>;
    } },
    { key: "message", header: "Problem", render: (e) => (
      <div data-testid="ai-error-row">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{e.message}</p>
        <p className="text-[11px] text-slate-500">
          {e.key_label ? `Key: ${e.key_label} · ` : ""}{e.http_status ? `HTTP ${e.http_status} · ` : ""}first {dateTime(e.first_seen)}
        </p>
      </div>
    ) },
    { key: "last_seen", header: "Last seen", sort: "last_seen", render: (e) => <span className="text-xs">{dateTime(e.last_seen)}</span> },
    { key: "count", header: "Count", sort: "count", headClassName: "text-right", className: "text-right", render: (e) => <span className="text-xs font-black">×{e.count}</span> },
  ];
  return (
    <DataTable
      table={d.errorsT} columns={columns} title="Recent problems" searchPlaceholder="Search problems…" rowKey={(e) => e.id}
      toolbar={<button type="button" disabled={!d.errorsT.total || !!d.busyId} onClick={d.clearErrors} className={ghostBtn} data-testid="ai-errors-clear">Clear</button>}
      empty={{ title: "No problems recorded", body: "Kept for 14 days. A crash that repeats is one line with a count." }}
    />
  );
}
