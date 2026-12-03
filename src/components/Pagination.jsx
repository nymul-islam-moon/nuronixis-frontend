import { PAGE_SIZES } from "../lib/serverTable";

const btn =
  "h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors";
const selectCls =
  "h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20";

/**
 * The one footer every table uses: "Showing a–b of N" on the left; rows per page, Previous and Next on the
 * right. Pass `totalItems` for a counted list, or `hasNext` / `hasPrev` when only the neighbours are known.
 */
export default function Pagination({ currentPage, totalItems, pageSize, onPageChange, onPageSizeChange, hasNext, hasPrev }) {
  const counted = typeof totalItems === "number";
  const totalPages = counted ? Math.max(1, Math.ceil(totalItems / pageSize)) : null;
  const prevOk = counted ? currentPage > 1 : !!hasPrev;
  const nextOk = counted ? currentPage < totalPages : !!hasNext;
  if (!onPageSizeChange && !prevOk && !nextOk) return null;

  const from = (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);
  return (
    <div className="flex flex-col gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {counted ? `Showing ${from}–${to} of ${totalItems}` : `Page ${currentPage}`}
      </p>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {onPageSizeChange && (
          <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
            Rows
            <select value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))} className={selectCls} aria-label="Rows per page">
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
        <button type="button" className={btn} disabled={!prevOk} onClick={() => onPageChange(currentPage - 1)}>Previous</button>
        <button type="button" className={btn} disabled={!nextOk} onClick={() => onPageChange(currentPage + 1)}>Next</button>
      </div>
    </div>
  );
}
