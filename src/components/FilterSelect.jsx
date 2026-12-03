// The one dropdown filter every table toolbar uses. options: [[value, label], ...]
export const FILTER_CONTROL =
  "h-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500";

export default function FilterSelect({ label, value, onChange, options, className = "" }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
      className={`${FILTER_CONTROL} w-full sm:w-auto px-3 ${className}`}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
