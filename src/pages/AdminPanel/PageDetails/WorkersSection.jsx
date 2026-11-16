export default function WorkersSection({ d }) {
  const { page } = d;
  return (
    <>
      {/* Workers — live per-page panel. One shared pool for every page
          (no per-plan allocation); "currently working" is a live count. */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 sm:p-6 shadow-sm">
        <h2 className="text-base font-black text-slate-900 dark:text-white mb-1">
          Workers
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          All pages share one worker pool, first come first served — no per-plan allocation.
        </p>
        {!page.worker_panel?.room_configured ? (
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-4 py-3">
            ⚠️ No worker room configured — set SERVER_CORES in .env and restart.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                Shared Pool
              </p>
              <p className="text-xl font-black text-slate-900 dark:text-white">
                {page.worker_panel?.total_workers ?? "—"}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                Currently Working
              </p>
              <p className="text-xl font-black text-slate-900 dark:text-white">
                {page.worker_panel?.currently_working ?? 0}
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
