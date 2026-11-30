/* Read-only "View" for a table row (opened from the row's ⋮ menu): tables
   keep only the key columns, everything else is shown here as a label / value list. */

// fields: [{ label, value }] — value can be text or JSX; null/""/undefined render as "—".
export default function ViewModal({ title, subtitle, fields = [], onClose, children }) {
  return (
    <div className="fixed inset-0 z-[100010] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5 dark:border-gray-800">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate font-mono text-xs text-gray-400">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-200">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-4">
          <dl className="divide-y divide-gray-100 dark:divide-gray-800">
            {fields.map(({ label, value }) => (
              <div key={label} className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</dt>
                <dd className="col-span-2 break-words text-sm text-gray-800 dark:text-white/90">
                  {value === null || value === undefined || value === "" ? <span className="text-gray-400">—</span> : value}
                </dd>
              </div>
            ))}
          </dl>
          {children}
        </div>
      </div>
    </div>
  );
}
