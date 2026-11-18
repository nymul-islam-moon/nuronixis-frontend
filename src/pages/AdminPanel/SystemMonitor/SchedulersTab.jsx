import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSchedulers } from "../../../hooks/useSchedulers";
import { Card, Skeleton, btnGhost, btnPrimary, fmtAgo, fmtTime, inputCls } from "./ui";

// Console → System → Schedulers. Each job runs every day at its time (Bangladesh time) with its own settings.
// Today: the order export (orders → Google Sheets). The Customers sheet is connected here too.

const SUMMARY_LABELS = {
  orders_saved: "Orders saved to sheets",
  rows_written: "Sheet rows written",
  customers_saved: "Customers saved",
  orders_kept: "Orders kept in the system",
  orders_deleted_unsaved: "Old orders deleted (no sheet)",
  pages: "Pages",
  failed_pages: "Pages whose sheet failed",
  customers_error: "Customers sheet error",
  error: "Error",
};

const STATUS_TONE = {
  ok: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  partial: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};

function Summary({ summary }) {
  const rows = Object.entries(summary || {}).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && !v.length));
  if (!rows.length) return null;
  return (
    <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-1 dark:border-slate-800">
          <dt className="text-slate-500 dark:text-slate-400">{SUMMARY_LABELS[k] || k}</dt>
          <dd className="font-bold text-slate-800 dark:text-slate-200 break-all text-right">{Array.isArray(v) ? v.length : String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

function JobCard({ job, d }) {
  const [time, setTime] = useState(job.daily_time);
  const [opts, setOpts] = useState(() => Object.fromEntries(job.options.map((o) => [o.name, o.value])));
  useEffect(() => {
    setTime(job.daily_time);
    setOpts(Object.fromEntries(job.options.map((o) => [o.name, o.value])));
  }, [job.daily_time, job.options]);
  const dirty = time !== job.daily_time || job.options.some((o) => String(opts[o.name]) !== String(o.value));

  return (
    <Card
      title={job.title}
      subtitle={job.description}
      action={
        <button type="button" className={btnGhost} disabled={!!d.busy || job.running} onClick={() => d.runNow(job.key)} data-testid={`run-${job.key}`}>
          {job.running ? "Running…" : "Run now"}
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="block text-xs font-bold text-slate-600 dark:text-slate-300">Runs every day at</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`${inputCls} mt-1 w-full dark:[color-scheme:dark]`} data-testid="job-time" />
          <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">{job.timezone}</span>
        </label>
        {job.options.map((o) => (
          <label key={o.name} className="block">
            <span className="block text-xs font-bold text-slate-600 dark:text-slate-300">{o.label}</span>
            <div className="mt-1 flex items-center gap-2">
              <input type="number" min={o.min} max={o.max} value={opts[o.name]} onChange={(e) => setOpts({ ...opts, [o.name]: e.target.value })}
                className={`${inputCls} w-28`} data-testid={`opt-${o.name}`} />
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{o.unit}</span>
            </div>
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Next run: <span className="font-bold text-slate-800 dark:text-slate-200">{fmtTime(job.next_run_at)}</span>
          {" · "}Last run: <span className="font-bold text-slate-800 dark:text-slate-200">{job.last_run_at ? fmtAgo(job.last_run_at) : "never"}</span>
          {job.last_status && <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_TONE[job.last_status] || ""}`}>{job.last_status}</span>}
        </p>
        <button type="button" className={btnPrimary} disabled={!dirty || !!d.busy} data-testid={`save-${job.key}`}
          onClick={() => d.save(job.key, { daily_time: time, options: Object.fromEntries(Object.entries(opts).map(([k, v]) => [k, Number(v)])) })}>
          {d.busy === `save:${job.key}` ? "Saving…" : "Save"}
        </button>
      </div>
      <Summary summary={job.last_summary} />
    </Card>
  );
}

function CustomersSheetCard({ d }) {
  const s = d.sheet;
  return (
    <Card
      title="Customers sheet"
      subtitle="Each order's customer (name, phone, address, Page) is added to this Google Sheet at the order export. It is made in the Google account you connect."
    >
      {!s ? <Skeleton rows={1} /> : !s.configured ? (
        <p className="text-sm text-amber-700 dark:text-amber-400">Google is not set up on the server yet: add GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET and GOOGLE_OAUTH_REDIRECT_URI to the backend .env.</p>
      ) : s.connected ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-bold text-slate-900 dark:text-white">Connected{s.email ? ` · ${s.email}` : ""}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Last saved: {s.last_export_at ? fmtAgo(s.last_export_at) : "not yet"}</p>
            {s.last_error && <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">{s.last_error}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={s.sheet_url} target="_blank" rel="noreferrer" className={btnPrimary} data-testid="open-customers-sheet">Open sheet ↗</a>
            <button type="button" className={btnGhost} disabled={!!d.busy} onClick={d.disconnectSheet}>Disconnect</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">Not connected. Customers are not saved anywhere until you connect a Google account.</p>
          <button type="button" className={btnPrimary} disabled={!!d.busy} onClick={d.connectSheet} data-testid="connect-customers-sheet">Connect Google Sheet</button>
        </div>
      )}
    </Card>
  );
}

export default function SchedulersTab() {
  const d = useSchedulers();
  const [params, setParams] = useSearchParams();
  const google = params.get("google");
  const { setNotice, setError } = d;
  useEffect(() => {
    if (!google) return;
    if (google === "connected") setNotice("Customers sheet connected. Your Google account now has Nuronixis_customer_records.");
    else setError("Google Sheet was not connected. Please try again.");
    const next = new URLSearchParams(params);
    next.delete("google"); next.delete("reason");
    setParams(next, { replace: true });
  }, [google, params, setParams, setNotice, setError]);

  return (
    <div className="space-y-5">
      {d.notice && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300">{d.notice}</p>}
      {(d.error || d.loadError) && <p className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300">{d.error || d.loadError}</p>}
      {d.loading ? <Skeleton rows={4} /> : d.jobs.map((job) => <JobCard key={job.key} job={job} d={d} />)}
      <CustomersSheetCard d={d} />
    </div>
  );
}
