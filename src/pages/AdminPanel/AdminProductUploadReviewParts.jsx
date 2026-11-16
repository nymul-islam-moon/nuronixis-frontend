import { useState, useRef, useEffect } from "react";
import { groupProducts } from "../../utils/variants";

// Products waiting for review on a page: a product with all its variants counts once.
const productCount = (rows) => (rows?.length ? groupProducts(rows).length : 0);

export const ITEMS_PER_PAGE = 10;

// ── Searchable page combobox ──────────────────────────────────────────────────
export function PageCombobox({ pages, uploadsByPage, jobs, value, onChange }) {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pagesWithUploads = pages.filter((p) => (uploadsByPage[p.id]?.length || 0) > 0 || jobs[p.id]);

  const filtered = pagesWithUploads.filter((p) => {
    if (!search.trim()) return true;
    const name = (p.page_name || p.page_username || "").toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const selectedPage  = pages.find((p) => p.id === value);
  const selectedName  = selectedPage ? (selectedPage.page_name?.trim() || selectedPage.page_username) : "Select a page…";
  const selectedCount = value ? productCount(uploadsByPage[value]) : 0;

  return (
    <div ref={ref} className="relative w-full sm:w-80">
      <button
        type="button"
        onClick={() => { setOpen((o) => !o); setSearch(""); }}
        className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none focus:ring-[3px] focus:ring-blue-500/10 ${
          open
            ? "border-blue-400 dark:border-blue-600 bg-white dark:bg-gray-900"
            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-blue-300 dark:hover:border-blue-700"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {value && jobs[value] && <span className="flex-shrink-0">⏳</span>}
          <span className={`truncate font-medium ${value ? "text-gray-800 dark:text-white/90" : "text-gray-400 dark:text-gray-500"}`}>
            {selectedName}
          </span>
          {value && (
            <span className="flex-shrink-0 text-xs font-normal text-gray-400 dark:text-gray-500">
              ({selectedCount} pending)
            </span>
          )}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 dark:border-gray-800">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
              <input autoComplete="off"
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pages…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-blue-300 dark:focus:border-blue-700"
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-4 py-4 text-xs text-center text-gray-400 dark:text-gray-500">No pages found</p>
            ) : (
              filtered.map((p) => {
                const name    = p.page_name?.trim() || p.page_username;
                const count   = productCount(uploadsByPage[p.id]);
                const active  = value === p.id;
                const hasJob  = !!jobs[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { onChange(p.id); setOpen(false); setSearch(""); }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {hasJob && <span className="flex-shrink-0 text-sm">⏳</span>}
                      <span className="truncate font-medium">{name}</span>
                    </span>
                    <span className={`flex-shrink-0 text-xs ${active ? "text-blue-500 dark:text-blue-400" : "text-gray-400 dark:text-gray-500"}`}>
                      {count} pending
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, dot, loading, sub }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-white/[0.03] sm:p-5 md:p-6">
      <p className="text-[10px] sm:text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 sm:mb-2 leading-tight">{label}</p>
      <p className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white/90">
        {loading
          ? <span className="inline-block w-16 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          : value}
      </p>
      {sub && !loading && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{sub}</p>}
      {dot && <span className={`mt-2 inline-block w-1.5 h-1.5 rounded-full ${dot}`} />}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
// Translate backend "Cannot X product in 'STATUS' status" errors into
// something an admin can act on. Everything else falls through as-is.
export function friendlyActionError(rawMessage) {
  const stale = /Cannot (approve|reject) product in '(\w+)' status/.exec(rawMessage || "");
  if (stale) {
    const [, action, status] = stale;
    if (status === "live") {
      return "This product is already live. Refresh the list to see current pending items.";
    }
    if (status === "rejected") {
      return "This product has already been rejected. Refresh the list to see current pending items.";
    }
    if (status === "pending") {
      return "This product hasn't been submitted for review yet. Refresh the list.";
    }
    return `This product is in '${status}' status and can no longer be ${action}d. Refresh the list.`;
  }
  return rawMessage || "Unknown error";
}