import { StatusBadge } from "../../components/Badge";
import { PRODUCT_REVIEW_STATUS_MAP } from "../../constants/statusMaps";

export const SELLING_OPTIONS = [
  { value: "continue", label: "Continue" },
  { value: "hold", label: "Hold" },
];

export const SELLING_FILTERS = [
  { key: "all", label: "All" },
  { key: "continue", label: "Selling" },
  { key: "hold", label: "On hold" },
  { key: "out", label: "Stock out" },
];

export const PAGE_SIZE = 20;

export function StatCard({ label, value, dot, loading, icon }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 sm:p-6 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">{label}</p>
        {icon && <span className="hidden sm:inline text-xl opacity-80">{icon}</span>}
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {loading ? (
            <span className="inline-block w-16 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : (
            value ?? 0
          )}
        </p>
        {dot && <span className={`h-2.5 w-2.5 rounded-full ${dot} ring-4 ring-slate-100 dark:ring-slate-800/50`} />}
      </div>
    </div>
  );
}

export function SkeletonRows({ cols = 6, rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-slate-100 dark:border-slate-800/80">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className="px-6 py-4">
          <span className="inline-block h-4 w-full max-w-[120px] rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

export function ProductStatusBadge({ status }) {
  return <StatusBadge value={status} statusMap={PRODUCT_REVIEW_STATUS_MAP} />;
}

export function StockBadge({ stock }) {
  if (stock === undefined || stock === null) return <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold">—</span>;
  if (stock === 0) {
    return (
      <span className="inline-flex items-center whitespace-nowrap text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50">
        0 • Stock out
      </span>
    );
  }
  if (stock <= 10) {
    return (
      <span className="inline-flex items-center whitespace-nowrap text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
        {stock} units • Low
      </span>
    );
  }
  return <span className="whitespace-nowrap text-xs font-bold text-slate-700 dark:text-slate-300">{stock} units</span>;
}