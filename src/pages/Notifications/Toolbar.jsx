import { inputCls } from "../ManagerPanel/ui";
import Tabs from "../../components/Tabs";
import { SEVERITIES, categoriesFor } from "../../components/notifications/meta";

// Status tabs, category chips, severity, unread only and search.
export default function Toolbar({ d }) {
  const { filters, setFilter } = d;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs testIdPrefix="status" value={filters.status} onChange={(v) => setFilter("status", v)}
          items={[["all", "All"], ["open", "Open"], ["resolved", "Resolved"]].map(([key, label]) => ({ key, label }))} />
        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={filters.unread} onChange={(e) => setFilter("unread", e.target.checked)} className="h-4 w-4 accent-brand-600" data-testid="unread-only" />
          Unread only
        </label>
      </div>
      <Tabs testIdPrefix="category" value={filters.category || ""} onChange={(v) => setFilter("category", v)}
        items={[{ key: "", label: "All kinds" }, ...categoriesFor(d.role).map((c) => ({ key: c.key, label: c.label }))]} />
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
