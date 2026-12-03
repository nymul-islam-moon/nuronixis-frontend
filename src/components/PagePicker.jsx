import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchList, fetchPage } from "../api";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { QK } from "../lib/queryKeys";
import { SEARCH_DELAY_MS } from "../lib/serverTable";

const OPTIONS_LIMIT = 20;
const label = (p) => p?.page_name || p?.page_username || "Unnamed";

/**
 * A Page chooser that never loads every Page: it asks the server for the first 20 matches of
 * what you type (`/api/admin/pages/options?q=`). `value` is the chosen Page id ("" = none);
 * `onChange(page)` gets the option row ({id, page_name, page_username}) or null when cleared.
 */
export default function PagePicker({ value, onChange, placeholder = "Search pages…", allowClear = false, className = "" }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState(null);
  const box = useRef(null);
  const term = useDebouncedValue(text.trim(), SEARCH_DELAY_MS);

  // A Page chosen elsewhere (link, notification) arrives as an id only: look up its name once.
  const known = chosen && chosen.id === value ? chosen : null;
  const lookup = useQuery({
    queryKey: QK.ADMIN_PAGE(value), queryFn: () => fetchPage(value), enabled: !!value && !known, staleTime: 5 * 60_000,
  });
  const selected = known || (lookup.data && lookup.data.id === value ? lookup.data : null);

  const options = useQuery({
    queryKey: QK.LIST("page-options", { q: term }),
    queryFn: ({ signal }) => fetchList("/api/admin/pages/options", { offset: 0, limit: OPTIONS_LIMIT, q: term }, { signal }),
    enabled: open,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = (page) => { setChosen(page); setText(""); setOpen(false); onChange(page); };
  const rows = options.data?.items ?? [];

  return (
    <div ref={box} className={`relative ${className}`}>
      <input
        type="text" autoComplete="off" aria-label="Choose a page" aria-expanded={open}
        value={open ? text : (selected ? label(selected) : "")}
        onFocus={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); }}
        placeholder={selected ? label(selected) : placeholder}
        className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 pr-9 text-sm text-gray-800 placeholder:text-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
      />
      {allowClear && value && !open && (
        <button type="button" aria-label="Clear page" onClick={() => pick(null)}
          className="absolute inset-y-0 right-2 px-2 text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
      )}
      {open && (
        <div role="listbox" className="absolute z-30 mt-1 w-full max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg">
          {options.isPending ? (
            <p className="px-4 py-3 text-xs text-slate-400">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="px-4 py-3 text-xs text-slate-400">No pages match.</p>
          ) : (
            rows.map((p) => (
              <button key={p.id} type="button" role="option" aria-selected={p.id === value} onClick={() => pick(p)}
                className={`block w-full px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 ${p.id === value ? "bg-brand-50 dark:bg-brand-500/10" : ""}`}>
                <span className="block text-sm font-medium text-slate-900 dark:text-white">{label(p)}</span>
                <span className="block text-xs text-slate-500">{p.page_username}</span>
              </button>
            ))
          )}
          {options.data?.hasNext && <p className="px-4 py-2 text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800">Showing the first {OPTIONS_LIMIT}. Keep typing to narrow.</p>}
        </div>
      )}
    </div>
  );
}
