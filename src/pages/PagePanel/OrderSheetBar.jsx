// Orders screen: the shop's Google Sheet. Connected → open it, Sync (confirmed orders go to the sheet and leave the system,
// unconfirmed orders and preorders come back; a few times a day), clear the sheet (Confirmed tab);
// not connected → connect, with how long orders stay without a sheet.

const btn = "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors disabled:opacity-50";
const primary = `${btn} bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500`;
const ghost = `${btn} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800`;

function to12h(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const SheetIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <rect x="4" y="3" width="16" height="18" rx="2" /><path d="M4 9h16M4 15h16M10 9v12" />
  </svg>
);

export default function OrderSheetBar({ sheet, busy, onConnect, onDisconnect, onSync, onClear }) {
  if (!sheet) return null;
  const time = to12h(sheet.export_time);
  const left = Math.max((sheet.syncs_per_day ?? 0) - (sheet.syncs_used_today ?? 0), 0);
  if (!sheet.configured) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        Google Sheet saving is not available yet. Orders stay here for {sheet.keep_unconnected_days} days.
      </div>
    );
  }
  if (!sheet.connected) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-950/40 sm:flex-row sm:items-center sm:justify-between" data-testid="sheet-bar">
        <div className="flex items-start gap-3 text-amber-800 dark:text-amber-300">
          <SheetIcon />
          <div>
            <p className="text-sm font-extrabold">Connect Google Sheet to keep your order records</p>
            <p className="mt-0.5 text-xs font-semibold">
              Every day at {time} your orders move to your own Google Sheet. Without a sheet they are deleted after {sheet.keep_unconnected_days} days.
            </p>
          </div>
        </div>
        <button type="button" className={primary} disabled={!!busy} onClick={onConnect} data-testid="connect-sheet">
          {busy === "connect" ? "Opening Google…" : "Connect Google Sheet"}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/50 dark:bg-emerald-950/30 lg:flex-row lg:items-center lg:justify-between" data-testid="sheet-bar">
      <div className="flex items-start gap-3 text-emerald-800 dark:text-emerald-300">
        <SheetIcon />
        <div className="min-w-0">
          <p className="text-sm font-extrabold">Orders move to your Google Sheet every day at {time}</p>
          <p className="mt-0.5 text-xs font-semibold break-words">
            {sheet.email ? `${sheet.email} · ` : ""}Sync saves your confirmed orders to the sheet and removes them from the system, then brings unconfirmed orders and preorders back. Only complete rows are fetched, so edit the sheet with care.
          </p>
          {sheet.last_error && <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">Last save failed: {sheet.last_error}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={sheet.sheet_url} target="_blank" rel="noreferrer" className={primary} data-testid="open-sheet">Open Google Sheet ↗</a>
        <button type="button" className={ghost} disabled={!!busy || left === 0} onClick={onSync} data-testid="sync-sheet"
          title="Save all confirmed orders (with their customers) to your Google Sheet and remove them from the system, then bring unconfirmed orders and preorders back from the sheet">
          {busy === "sync" ? "Syncing…" : `Sync (${left} left today)`}
        </button>
        <button type="button" className={ghost} disabled={!!busy} onClick={onClear} data-testid="clear-confirmed"
          title="Clear the confirmed orders from your Google Sheet only. Nothing is deleted from the system">
          {busy === "clear" ? "Clearing…" : "Clear sheet"}
        </button>
        <button type="button" className={ghost} disabled={!!busy} onClick={onDisconnect} data-testid="disconnect-sheet">Disconnect</button>
      </div>
    </div>
  );
}
