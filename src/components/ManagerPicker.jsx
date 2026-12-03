import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchList } from "../api";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { QK } from "../lib/queryKeys";
import { SEARCH_DELAY_MS } from "../lib/serverTable";

const OPTIONS_LIMIT = 20;
const label = (m) => (m ? `${m.full_name} (${m.email})` : "");

/**
 * A manager chooser that never loads every manager: it asks the server for the first 20 active
 * matches of what you type. `value` is the manager id ("" = none), `valueLabel` the name to show
 * until something is picked, `onChange(manager | null)` gets the option row.
 */
export default function ManagerPicker({ value, valueLabel = "", onChange, placeholder = "Search managers…", allowClear = false, testId, className = "" }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState(null);
  const box = useRef(null);
  const term = useDebouncedValue(text.trim(), SEARCH_DELAY_MS);

  const options = useQuery({
    queryKey: QK.LIST("manager-options", { q: term }),
    queryFn: ({ signal }) => fetchList("/api/admin/managers", { offset: 0, limit: OPTIONS_LIMIT, q: term, active: "true", sort: "full_name", order: "asc" }, { signal }),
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

  const shown = value ? (chosen && chosen.id === value ? label(chosen) : valueLabel) : "";
  const pick = (m) => { setChosen(m); setText(""); setOpen(false); onChange(m); };
  const rows = options.data?.items ?? [];

  return (
    <div ref={box} className={`relative ${className}`}>
      <input
        type="text" autoComplete="off" aria-label="Choose a manager" aria-expanded={open} data-testid={testId}
        value={open ? text : shown}
        onFocus={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); }}
        placeholder={shown || placeholder}
        className="h-10 w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 px-3.5 pr-9 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
      />
      {allowClear && value && !open && (
        <button type="button" aria-label="Clear manager" onClick={() => pick(null)}
          className="absolute inset-y-0 right-2 px-2 text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
      )}
      {open && (
        <div role="listbox" className="absolute z-30 mt-1 w-full max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg">
          {options.isPending ? <p className="px-4 py-3 text-xs text-slate-400">Loading…</p>
            : rows.length === 0 ? <p className="px-4 py-3 text-xs text-slate-400">No managers match.</p>
            : rows.map((m) => (
              <button key={m.id} type="button" role="option" aria-selected={m.id === value} onClick={() => pick(m)}
                className={`block w-full px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 ${m.id === value ? "bg-brand-50 dark:bg-brand-500/10" : ""}`}>
                <span className="block text-xs font-bold text-slate-900 dark:text-white">{m.full_name}</span>
                <span className="block text-[11px] text-slate-500">{m.email}</span>
              </button>
            ))}
          {options.data?.hasNext && <p className="px-4 py-2 text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800">Showing the first {OPTIONS_LIMIT}. Keep typing to narrow.</p>}
        </div>
      )}
    </div>
  );
}
