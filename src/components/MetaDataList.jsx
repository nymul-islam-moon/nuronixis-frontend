// What Meta itself says about the Page, read live when the buttons are pressed (super admin and manager panels;
// `d` holds page, metaData, metaDataLoading, metaDataError, refreshing and the two handlers). Every row names the Meta
// call it came from; a row Meta refuses shows Meta's own error. The Page token is never shown.
function Value({ row }) {
  if (!row.ok && row.error) return <span className="text-rose-600 dark:text-rose-400">{row.error}</span>;
  if (row.kind === "image") {
    return row.value
      ? <img src={row.value} alt="Page profile" className="h-12 w-12 rounded-full object-cover" referrerPolicy="no-referrer" />
      : <span className="text-slate-400">—</span>;
  }
  if (row.kind === "list") {
    return (
      <span className="flex flex-wrap justify-end gap-1">
        {(row.value || []).map((v) => (
          <span key={v} className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-200">{v}</span>
        ))}
      </span>
    );
  }
  const text = Array.isArray(row.value) ? row.value.join(", ") : row.value;
  if (typeof text === "string" && text.startsWith("https://")) {
    return <a href={text} target="_blank" rel="noreferrer" className="break-all text-brand-600 underline dark:text-brand-400">{text}</a>;
  }
  return <span className="font-semibold text-slate-900 dark:text-white">{text ?? "—"}</span>;
}

const linkBtn = "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";

export default function MetaDataList({ d }) {
  const { page, metaData, metaDataLoading, metaDataError, refreshing, handleCheckMetaData, handleRefreshSubscription } = d;
  const connected = !!page.is_meta_connected;
  const busy = metaDataLoading || refreshing;
  return (
    <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800" data-testid="meta-data">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-900 dark:text-white">Meta connection</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Read from Meta when you press a button. Nothing here is saved or made up.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleCheckMetaData} disabled={busy} data-testid="check-meta-data"
            className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300">
            {metaDataLoading ? "Reading from Meta…" : "Check Meta connection"}
          </button>
          <button onClick={handleRefreshSubscription} disabled={busy || !connected} data-testid="refresh-subscription"
            title={connected ? undefined : "Connect the Page first"}
            className="rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-50">
            {refreshing ? "Subscribing…" : "Refresh subscription"}
          </button>
        </div>
      </div>

      {metaDataError && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400">{metaDataError}</p>}

      {metaData?.refresh && (
        <p data-testid="refresh-result"
          className={`mb-3 rounded-xl px-3 py-2 text-xs font-semibold ${metaData.refresh.ok ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"}`}>
          {metaData.refresh.ok ? "Meta accepted the subscription: " : "Meta refused the subscription: "}{metaData.refresh.message}
        </p>
      )}

      {metaData && (() => {
        const failed = metaData.rows.filter((r) => !r.ok).length;
        const good = metaData.status === "connected" && failed === 0;
        return (
          <p data-testid="meta-summary"
            className={`mb-3 rounded-xl px-3 py-2 text-xs font-bold ${good ? "bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300" : "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"}`}>
            {metaData.status !== "connected" ? "Meta not connected: this Page has no Facebook connection yet. The page owner connects it from their dashboard (Connect Facebook Page)."
              : good ? "Healthy: Meta answered every check and the Page is subscribed."
              : `${failed} item${failed > 1 ? "s" : ""} need${failed > 1 ? "" : "s"} attention: see the red rows.`}
          </p>
        );
      })()}

      {metaData && (
        <>
          {metaData.rows.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 text-xs dark:divide-slate-800 dark:border-slate-800">
            {metaData.rows.map((row) => (
              <li key={row.key} data-testid="meta-row" data-ok={row.ok ? "yes" : "no"} className="flex items-start justify-between gap-4 px-4 py-2.5">
                <div className="min-w-0 shrink-0">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">{row.label}</div>
                  <div className="font-mono text-[10px] text-slate-400">{row.source}</div>
                </div>
                <div className="min-w-0 text-right"><Value row={row} /></div>
              </li>
            ))}
          </ul>
          )}
          <p className="mt-2 text-[11px] text-slate-400">Read just now ({new Date(metaData.checked_at).toLocaleTimeString()}).</p>
          {/* Only for a connected Page: nothing to verify otherwise, and Meta's own dashboard would just open the
              signed-in Facebook account. */}
          {(metaData.page_url || metaData.dashboard_url) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {metaData.page_url && (
                <a href={metaData.page_url} target="_blank" rel="noreferrer" data-testid="meta-page-link" className={linkBtn}>
                  Open the Page on Facebook ↗
                </a>
              )}
              {metaData.dashboard_url && (
                <a href={metaData.dashboard_url} target="_blank" rel="noreferrer" data-testid="meta-dashboard-link" className={linkBtn}>
                  Webhooks of the app in the Meta dashboard ↗
                </a>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
