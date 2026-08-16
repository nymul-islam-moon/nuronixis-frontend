import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchAdminActivityLog } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

const PAGE_SIZE = 50;

export default function AdminActivityLog() {
  useAuthGuard("admin");

  const [kind, setKind] = useState("");
  const [actor, setActor] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [offset, setOffset] = useState(0);

  // Debounce-free — a manual "Apply filters" button drives the query.
  const [applied, setApplied] = useState({ kind: "", actor: "", result: "", start_date: "", end_date: "", offset: 0, limit: PAGE_SIZE });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-activity-log", applied],
    queryFn: () => fetchAdminActivityLog(applied),
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const knownKinds = data?.known_kinds ?? [];
  const scannedFromEnd = data?.scanned_from_end;

  function applyFilters(nextOffset = 0) {
    setOffset(nextOffset);
    setApplied({
      kind: kind.trim(),
      actor: actor.trim(),
      result: resultFilter.trim(),
      start_date: startDate,
      end_date: endDate,
      offset: nextOffset,
      limit: PAGE_SIZE,
    });
  }

  function resetFilters() {
    setKind(""); setActor(""); setResultFilter(""); setStartDate(""); setEndDate("");
    setOffset(0);
    setApplied({ kind: "", actor: "", result: "", start_date: "", end_date: "", offset: 0, limit: PAGE_SIZE });
  }

  const hasNext = offset + PAGE_SIZE < total;
  const hasPrev = offset > 0;

  return (
    <Layout>
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Activity log</h2>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {isLoading ? "…" : `${total} matches`}
            {scannedFromEnd && (
              <span className="ml-2 text-amber-600 dark:text-amber-400">(scanned recent window only)</span>
            )}
          </span>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Kind</label>
              <select value={kind} onChange={(e) => setKind(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                <option value="">All</option>
                {knownKinds.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Actor (email / username / id)</label>
              <input type="text" value={actor} onChange={(e) => setActor(e.target.value)} placeholder="e.g. admin@… or page_username"
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Result</label>
              <input type="text" value={resultFilter} onChange={(e) => setResultFilter(e.target.value)} placeholder="e.g. success"
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Start date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">End date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>
            <div className="flex items-end gap-2">
              <button onClick={() => applyFilters(0)}
                      className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                Apply
              </button>
              <button onClick={resetFilters}
                      className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Kind</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
                ) : isError ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-red-500">{error?.message || "Failed to load."}</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No matching activity in the scanned window.</td></tr>
                ) : items.map((row, i) => {
                  const known = new Set(["ts", "kind", "result", "email", "page_username", "page_id", "identity"]);
                  const extras = Object.fromEntries(
                    Object.entries(row).filter(([k]) => !known.has(k))
                  );
                  return (
                    <tr key={i} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-600 dark:text-gray-400">{row.ts}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-800 dark:text-white/90">{row.kind}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <ResultPill value={row.result} />
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.email || row.page_username || row.page_id || row.identity || <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs font-mono">
                        {Object.keys(extras).length ? JSON.stringify(extras) : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {(hasPrev || hasNext) && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
              <button disabled={!hasPrev}
                      onClick={() => applyFilters(Math.max(0, offset - PAGE_SIZE))}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
                ← Newer
              </button>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Rows {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
              </span>
              <button disabled={!hasNext}
                      onClick={() => applyFilters(offset + PAGE_SIZE)}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
                Older →
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function ResultPill({ value }) {
  if (!value) return <span className="text-gray-400">—</span>;
  const lower = String(value).toLowerCase();
  const cls =
    lower === "success" || lower === "ok" || lower === "issued"
      ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300"
      : lower === "fail" || lower === "no_match" || lower === "invalid_or_expired"
      ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
      : "bg-gray-50 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{value}</span>;
}
