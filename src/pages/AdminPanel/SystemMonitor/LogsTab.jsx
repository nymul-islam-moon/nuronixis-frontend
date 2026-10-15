import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchOpsLogs } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import ViewModal from "../../../components/ViewModal";
import { Card, LEVEL_STYLE, Skeleton, btnGhost, fmtTime, inputCls } from "./ui";

const SOURCES = [["all", "All"], ["backend", "Backend"], ["worker", "Worker"], ["nginx", "Nginx"], ["frontend", "Browser"]];
const LEVELS = [["", "All levels"], ["warning", "Warnings + errors"], ["error", "Errors only"]];
const WINDOWS = [[15, "15 min"], [60, "1 hour"], [180, "3 hours"], [360, "6 hours"], [720, "12 hours"]];

export default function LogsTab({ initialRid = "" }) {
  const [source, setSource] = useState("all");
  const [level, setLevel] = useState("");
  const [sinceMinutes, setSinceMinutes] = useState(initialRid ? 720 : 60);
  const [qInput, setQInput] = useState("");
  const [ridInput, setRidInput] = useState(initialRid);
  const [applied, setApplied] = useState({ q: "", rid: initialRid });
  const [live, setLive] = useState(false);
  const [view, setView] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);   // phones: filters start collapsed

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["ops_logs", source, level, sinceMinutes, applied.q, applied.rid],
    queryFn: () => fetchOpsLogs({ source, level, sinceMinutes, q: applied.q, rid: applied.rid, limit: 300 }),
    refetchInterval: live ? 10_000 : false,
  });
  useAuthGuard(error);

  const apply = (e) => { e?.preventDefault(); setApplied({ q: qInput.trim(), rid: ridInput.trim() }); };
  const items = data?.items || [];

  return (
    <Card
      title="Logs"
      subtitle="Backend, worker, nginx and browser logs in one place, newest first. System logs are kept for 12 hours."
      action={
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} className="rounded" />
            Auto-refresh
          </label>
          <button className={btnGhost} onClick={() => refetch()} disabled={isFetching}>{isFetching ? "Loading…" : "Refresh"}</button>
        </div>
      }
    >
      <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}
        className={btnGhost + " mb-3 w-full justify-center sm:hidden"}>
        {filtersOpen ? "Hide filters" : "Filters"}{(level || applied.q || applied.rid || source !== "all") && !filtersOpen ? " (active)" : ""}
      </button>
      <form onSubmit={apply} className={`mb-4 ${filtersOpen ? "grid" : "hidden"} grid-cols-2 gap-2 sm:grid lg:grid-cols-6`}>
        <select aria-label="Source" className={inputCls} value={source} onChange={(e) => setSource(e.target.value)}>
          {SOURCES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Level" className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Time window" className={inputCls} value={sinceMinutes} onChange={(e) => setSinceMinutes(Number(e.target.value))}>
          {WINDOWS.map(([v, l]) => <option key={v} value={v}>Last {l}</option>)}
        </select>
        <input className={inputCls + " col-span-2 sm:col-span-1"} placeholder="Search text…" value={qInput} onChange={(e) => setQInput(e.target.value)} />
        <input className={inputCls + " col-span-2 sm:col-span-1"} placeholder="Request / trace id" value={ridInput} onChange={(e) => setRidInput(e.target.value)} />
        <button type="submit" className={btnGhost + " col-span-2 justify-center sm:col-span-1"}>Apply</button>
      </form>

      {isLoading ? <Skeleton rows={6} /> : error ? (
        <p className="text-sm text-rose-600">{error.message}</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">No log lines match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left">
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Time</th>
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Source</th>
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Level</th>
                <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((l, i) => (
                <tr key={i} onClick={() => setView(l)} className="cursor-pointer align-top hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="whitespace-nowrap px-3 py-2 text-slate-500 dark:text-slate-400">{fmtTime(l.ts)}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold text-slate-700 dark:text-slate-300">{l.source}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className={`rounded px-1.5 py-0.5 font-bold ${LEVEL_STYLE[l.level] || LEVEL_STYLE.info}`}>{l.level}</span>
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                    <span className="line-clamp-2 break-all">{l.msg}</span>
                    {l.exc && <span className="text-rose-500"> · traceback</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {items.length > 0 && <p className="mt-2 text-xs text-slate-400">{items.length} lines</p>}

      {view && (
        <ViewModal
          title={`${view.source} · ${view.level}`}
          subtitle={view.rid ? `id ${view.rid}` : undefined}
          onClose={() => setView(null)}
          fields={[
            { label: "Time", value: fmtTime(view.ts) },
            { label: "Logger", value: view.logger },
            { label: "Message", value: <span className="font-mono text-xs break-all">{view.msg}</span> },
            ...(view.rid ? [{ label: "Request / trace id", value: (
              <button className="font-mono text-xs text-brand-600 hover:underline" onClick={() => { setRidInput(view.rid); setApplied({ q: "", rid: view.rid }); setQInput(""); setView(null); }}>
                {view.rid} — show all lines
              </button>) }] : []),
          ]}
        >
          {view.exc && (
            <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-200">{view.exc}</pre>
          )}
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-bold text-slate-500">Raw entry</summary>
            <pre className="mt-2 max-h-60 overflow-auto rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-[11px] text-slate-700 dark:text-slate-300">{JSON.stringify(view, null, 2)}</pre>
          </details>
        </ViewModal>
      )}
    </Card>
  );
}
