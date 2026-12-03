import { Fragment } from "react";
import { ErrorAlert } from "./Alert";
import EmptyState from "./EmptyState";
import Pagination from "./Pagination";
import { SkeletonRows } from "./Skeleton";
import { PAGE_SIZES } from "../lib/serverTable";

const card = "rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm";
const control = "h-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500";
const MAX_SKELETON_ROWS = 10;

function SortIcon({ order, active }) {
  return (
    <svg className={`h-3 w-3 shrink-0 ${active ? "text-brand-500" : "text-slate-300 dark:text-slate-600"}`} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <path d="M6 1 9.5 5h-7z" opacity={active && order === "desc" ? 0.25 : 1} />
      <path d="M6 11 2.5 7h7z" opacity={active && order === "asc" ? 0.25 : 1} />
    </svg>
  );
}

/**
 * A table whose rows, search, sort and paging all come from the server. Presentational only:
 * every decision lives in `useServerTable`, which you pass as `table`.
 *
 * columns: [{ key, header, render: (row) => node, sort: "server_sort_field", firstOrder: "desc",
 *             className }]
 * title, toolbar (filters shown next to the search box), empty ({ icon, title, body, ... }),
 * onRowClick, rowKey are optional. `renderRow(row)` replaces the default row when one item needs several
 * <tr> (a product with its options folded under it); it must return keyed rows.
 */
export default function DataTable({
  table, columns, rowKey = (row) => row.id, title, toolbar, empty, searchPlaceholder = "Search…",
  noSearch = false, onRowClick, renderRow,
}) {
  const { rows, total, isLoading, isRefreshing, error } = table;
  const isEmpty = !isLoading && rows.length === 0;

  return (
    <div className={`${card} p-6 space-y-5`}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {title && (
          <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 whitespace-nowrap">
            {title}
            {!isLoading && !error && (
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                {total}
              </span>
            )}
          </h3>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:ml-auto">
          {toolbar}
          {!noSearch && (
            <div className="relative w-full sm:w-72">
              <span className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="search" autoComplete="off" aria-label="Search"
                value={table.search} onChange={(e) => table.setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className={`${control} w-full pl-10 pr-4 placeholder:text-slate-400`}
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
            Rows
            <select
              value={table.pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))}
              className={`${control} px-3`} aria-label="Rows per page"
            >
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3">
          <ErrorAlert message={error.message} className="flex-1" />
          <button type="button" onClick={table.retry} className="px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
            Retry
          </button>
        </div>
      )}

      {isEmpty && !error ? (
        table.narrowed ? (
          <EmptyState
            icon="🔍" title="No matches"
            body={table.q ? `Nothing found for "${table.q}".` : "Nothing matches the selected filters."}
            actionLabel="Clear search and filters" actionOnClick={table.clearAll}
          />
        ) : (
          <EmptyState {...{ title: "Nothing here yet", ...empty }} />
        )
      ) : (
        !isEmpty && (
          <div className="overflow-x-auto rounded-b-3xl" aria-busy={isLoading || isRefreshing}>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  {columns.map((col) => {
                    const sorted = col.sort && table.sort === col.sort;
                    return (
                      <th
                        key={col.key} scope="col" className={`px-6 py-3 ${col.headClassName || ""}`}
                        aria-sort={sorted ? (table.order === "asc" ? "ascending" : "descending") : undefined}
                      >
                        {col.sort ? (
                          <button type="button" onClick={() => table.toggleSort(col.sort, col.firstOrder)}
                            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white">
                            {col.header}
                            <SortIcon order={table.order} active={sorted} />
                          </button>
                        ) : (
                          <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{col.header}</p>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 dark:divide-slate-800/80 transition-opacity ${isRefreshing ? "opacity-50" : ""}`}>
                {isLoading ? (
                  <SkeletonRows count={Math.min(table.pageSize, MAX_SKELETON_ROWS)} cells={columns.length} />
                ) : (
                  rows.map((row) => renderRow ? <Fragment key={rowKey(row)}>{renderRow(row)}</Fragment> : (
                    <tr
                      key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/40 ${onRowClick ? "cursor-pointer" : ""}`}
                    >
                      {columns.map((col) => (
                        <td key={col.key} className={`px-6 py-4 text-sm text-slate-700 dark:text-slate-200 ${col.className || ""}`}>
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )
      )}

      {!isLoading && !isEmpty && (
        <Pagination
          currentPage={table.page} totalItems={total} pageSize={table.pageSize}
          onPageChange={table.setPage}
        />
      )}
    </div>
  );
}
