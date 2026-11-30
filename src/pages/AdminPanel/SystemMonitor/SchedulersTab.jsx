import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSchedulers } from "../../../hooks/useSchedulers";
import { Card, Skeleton, btnGhost, btnPrimary, fmtAgo, fmtBytes, fmtTime, inputCls } from "./ui";

// Console → System → Schedulers: every schedule of the system.
//   Scheduled by you   jobs whose daily time and settings the super admin sets (the order export)
//   Automatic          Maintenance: one hourly job that runs every cleanup step in turn; each step shows its last
//                      result and when it is next due (a step with nothing due costs no database work)
//   Redis timers       every timer kept in Redis (each key ends by itself), with live counts, grouped
//   Data limits        other data deleted by itself after a time limit
// The Customers sheet is connected here too.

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
  customers_cleared: "Customers cleared (cart and session)",
  webhook_records_deleted: "Webhook records deleted",
  ended_waits_deleted: "Ended waits deleted",
  kept_still_active: "Kept (wrote within 24 h)",
  freed_bytes: "Log space freed",
  warnings: "Warnings",
  test_lab_logs_removed: "Test Lab logs removed",
  products: "Products marked failed",
  jobs: "Jobs marked failed",
  pages_removed: "Pages removed",
  files_removed: "Files removed",
  errors_pruned: "Old errors removed",
  access_logs_pruned: "Token log rows removed",
  sessions_deleted: "Test sessions deleted",
  orders_deleted: "Test orders deleted",
  stock_released_units: "Stock given back (units)",
};

function Section({ title, hint, children }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">{title}</h2>
        {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function LastRun({ job }) {
  return (
    <p className="text-xs text-slate-500 dark:text-slate-400">
      Next run: <span className="font-bold text-slate-800 dark:text-slate-200">{fmtTime(job.next_run_at)}</span>
      {" · "}Last run: <span className="font-bold text-slate-800 dark:text-slate-200">{job.last_run_at ? fmtAgo(job.last_run_at) : "not yet"}</span>
      {job.last_status && <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_TONE[job.last_status] || ""}`}>{job.last_status}</span>}
    </p>
  );
}

const STEP_TONE = {
  ok: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  skipped: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};

// The numbers a step reported ("Pages removed: 2"); zeros and the status itself stay out.
function stepFacts(result) {
  return Object.entries(result || {})
    .filter(([k, v]) => k !== "status" && k !== "error" && v !== null && v !== undefined && v !== 0 && v !== "" && typeof v !== "object")
    .map(([k, v]) => `${SUMMARY_LABELS[k] || k.replace(/_/g, " ")}: ${show(k, v)}`);
}

// The steps of the Maintenance job: what each does, its last result and when it is next due.
function StepsList({ job }) {
  const results = job.last_summary?.steps || {};
  return (
    <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800" data-testid={`steps-${job.key}`}>
      {job.steps.map((st) => {
        const r = results[st.key];
        const facts = stepFacts(r);
        return (
          <li key={st.key} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4" data-testid={`step-${st.key}`}>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{st.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{st.description}</p>
              {facts.length > 0 && <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">{facts.join(" · ")}</p>}
              {r?.error && <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">{r.error}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
              {r && <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STEP_TONE[r.status] || ""}`}>{r.status === "skipped" ? "nothing due" : r.status}</span>}
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300" data-testid={`due-${st.key}`}>
                {st.every_hour ? "Every hour" : st.next_due_at ? `Due ${fmtTime(st.next_due_at)}` : "Nothing pending"}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// An automatic job: fixed system timing, its last run and Run now.
function AutoJobCard({ job, d }) {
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
      <p className="mb-2 text-xs font-bold text-brand-700 dark:text-brand-300" data-testid={`schedule-${job.key}`}>{job.schedule}</p>
      <LastRun job={job} />
      {job.steps ? <StepsList job={job} /> : <Summary summary={job.last_summary} />}
      {job.steps && job.last_summary?.error && <Summary summary={{ error: job.last_summary.error }} />}
    </Card>
  );
}

// One line with the live state of a Redis timer.
function liveLine(t) {
  if (t.key === "inbox" && t.conversations != null) {
    return `${t.conversations} conversation${t.conversations === 1 ? "" : "s"} kept now`
      + (t.next_end_at ? ` · next one disappears ${fmtTime(t.next_end_at)}` : "");
  }
  if (t.keys == null) return null;
  const n = `${t.keys}${t.capped ? "+" : ""}`;
  return `Active now: ${n}` + (t.keys && t.next_end_at ? ` · next ends ${fmtTime(t.next_end_at)}` : "");
}

function LimitRow({ title, detail, rule, live, tag, testId }) {
  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4" data-testid={testId}>
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          {title}
          {tag && <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 align-middle text-[10px] font-bold text-violet-800 dark:bg-violet-500/20 dark:text-violet-200">{tag}</span>}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
        {live && <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300" data-testid={`${testId}-live`}>{live}</p>}
      </div>
      <span className="shrink-0 self-start rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{rule}</span>
    </li>
  );
}

// Every timer kept in Redis, one card per group.
function RedisTimers({ items }) {
  const groups = [...new Set(items.map((t) => t.group))];
  return (
    <div className="grid gap-4 xl:grid-cols-2" data-testid="redis-timers">
      {groups.map((g) => (
        <Card key={g} title={g}>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.filter((t) => t.group === g).map((t) => (
              <LimitRow key={t.key} title={t.title} detail={t.detail} rule={t.rule} live={liveLine(t)}
                tag={t.redis === "Chat memory" ? "Chat memory" : null} testId={`redis-${t.key}`} />
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

// Other data deleted by itself after a time limit (no job needed).
function RetentionList({ items }) {
  return (
    <Card title="Kept for a limited time" subtitle="This data is deleted by itself; no job is needed.">
      <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="retention-list">
        {items.map((r) => <LimitRow key={r.key} title={r.title} detail={r.detail} rule={r.rule} testId={`retention-${r.key}`} />)}
      </ul>
    </Card>
  );
}

const STATUS_TONE = {
  ok: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  partial: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};

const show = (k, v) => {
  if (k === "freed_bytes") return fmtBytes(v);
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === "object") return JSON.stringify(v);
  return String(v);
};

function Summary({ summary }) {
  const rows = Object.entries(summary || {}).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && !v.length));
  if (!rows.length) return null;
  return (
    <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-1 dark:border-slate-800">
          <dt className="text-slate-500 dark:text-slate-400">{SUMMARY_LABELS[k] || k}</dt>
          <dd className="font-bold text-slate-800 dark:text-slate-200 break-all text-right">{show(k, v)}</dd>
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
        <LastRun job={job} />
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
      {d.loading ? <Skeleton rows={4} /> : (
        <>
          <Section title="Scheduled by you" hint="You choose the daily time and the settings.">
            {d.jobs.filter((j) => j.kind !== "auto").map((job) => <JobCard key={job.key} job={job} d={d} />)}
            <CustomersSheetCard d={d} />
          </Section>
          <Section title="Automatic" hint="One hourly job runs every cleanup step in turn. Page deletions and plan changes run at their exact time; the rest wait for the hour, and a step with nothing due costs no database work.">
            <div className="grid gap-4">
              {d.jobs.filter((j) => j.kind === "auto").map((job) => <AutoJobCard key={job.key} job={job} d={d} />)}
            </div>
          </Section>
          <Section title="Redis timers" hint="Everything kept in Redis ends by itself. Counts are live and refresh every 30 seconds.">
            <RedisTimers items={d.redis} />
          </Section>
          <Section title="Data limits">
            <RetentionList items={d.retention} />
          </Section>
        </>
      )}
    </div>
  );
}
