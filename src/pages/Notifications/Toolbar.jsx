import { inputCls } from "../ManagerPanel/ui";
import { SEVERITIES, categoriesFor } from "../../components/notifications/meta";

const chip = (on) => `px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${on ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"}`;

// Status tabs, category chips, severity, unread only and search.
export default function Toolbar({ d }) {
  const { filters, setFilter } = d;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {[["all", "All"], ["open", "Open"], ["resolved", "Resolved"]].map(([v, l]) => (
          <button key={v} type="button" onClick={() => setFilter("status", v)} className={chip(filters.status === v)} data-testid={`status-${v}`}>{l}</button>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-slate-200 dark:bg-slate-700 sm:block" />
        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={filters.unread} onChange={(e) => setFilter("unread", e.target.checked)} className="h-4 w-4 accent-brand-600" data-testid="unread-only" />
          Unread only
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setFilter("category", "")} className={chip(!filters.category)} data-testid="category-all">All kinds</button>
        {categoriesFor(d.role).map((c) => (
          <button key={c.key} type="button" onClick={() => setFilter("category", c.key)} className={chip(filters.category === c.key)} data-testid={`category-${c.key}`}>{c.label}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px]">
        <input value={d.search} onChange={(e) => d.setSearch(e.target.value)} placeholder="Search title, Page or text…" className={inputCls} data-testid="notification-search" />
        <select value={filters.severity} onChange={(e) => setFilter("severity", e.target.value)} className={inputCls} data-testid="severity-filter">
          <option value="">Any severity</option>
          {SEVERITIES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </div>
    </div>
  );
}
