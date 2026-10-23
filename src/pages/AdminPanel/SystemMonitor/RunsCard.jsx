import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { downloadTesterRunLog, fetchTesterRuns, planTesterLoad, startTesterLoad, stopTesterRun } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import ViewModal from "../../../components/ViewModal";
import { ErrorAlert } from "../../../components/Alert";
import { Card, Skeleton, Tile, btnGhost, btnPrimary, fmtAgo, fmtLeft, inputCls } from "./ui";

// Test Lab: start a load test on the chosen page, see saved runs, open a run's report and
// download its log (once; it is deleted right after, or 1 hour after the run ends).

const STATUS = {
  running: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  done: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  stopped: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};

const usd = (n) => `$${Number(n || 0).toFixed(Number(n) >= 1 ? 2 : 4)}`;
const sec = (ms) => `${(Number(ms || 0) / 1000).toFixed(2)} s`;

export default function RunsCard({ page }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(null);
  const [customers, setCustomers] = useState(20);
  const [concurrency, setConcurrency] = useState(10);
  const [ramp, setRamp] = useState(10);
  const [scriptText, setScriptText] = useState("");
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const runs = useQuery({
    queryKey: ["tester_runs", page.id],
    queryFn: () => fetchTesterRuns(page.id),
    refetchInterval: (q) => ((q.state.data?.items || []).some((r) => r.status === "running") ? 2000 : 15000),
  });
  useAuthGuard(runs.error);
  const items = runs.data?.items || [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["tester_runs", page.id] });

  const scriptLines = scriptText.split("\n").map((l) => l.trim()).filter(Boolean);
  const body = () => ({
    page_id: page.id, customers: Number(customers), concurrency: Number(concurrency), ramp_seconds: Number(ramp),
    ...(scriptLines.length ? { script: scriptLines } : {}),
  });

  async function check() {
    setBusy(true); setErr(null);
    try { setPlan((await planTesterLoad(body())).plan); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function start() {
    setBusy(true); setErr(null);
    try {
      await startTesterLoad({ ...body(), max_cost_usd: plan?.max_cost_usd });
      setPlan(null); refresh();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <Card
      title="Load test and runs"
      subtitle="Simulate many customers at once on this page and read the report. It runs inside the API server, so it measures the bot pipeline (database, search, AI calls) but not Meta, and it shares the server with real traffic: pick a quiet hour for big runs. It stops by itself at its cost limit."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Customers (max 200)
          <input type="number" min={1} max={200} className={`${inputCls} mt-1 w-full`} value={customers} onChange={(e) => { setCustomers(e.target.value); setPlan(null); }} />
        </label>
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">At the same time (max 50)
          <input type="number" min={1} max={50} className={`${inputCls} mt-1 w-full`} value={concurrency} onChange={(e) => { setConcurrency(e.target.value); setPlan(null); }} />
        </label>
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Ramp-up seconds (max 120)
          <input type="number" min={0} max={120} className={`${inputCls} mt-1 w-full`} value={ramp} onChange={(e) => { setRamp(e.target.value); setPlan(null); }} />
        </label>
        <div className="flex items-end">
          <button className={`${btnGhost} w-full justify-center`} onClick={check} disabled={busy}>Check price</button>
        </div>
      </div>

      <label className="mt-3 block text-xs font-bold text-slate-600 dark:text-slate-300">
        What each customer says (optional, one message per line, up to 10)
        <textarea
          rows={3} data-testid="load-script" className={`${inputCls} mt-1 w-full font-normal`}
          placeholder={"Leave empty for the default: hi, a product question, an add-to-cart line, cart, delivery.\nUse {product} for a random product name and {cart} for \"Name (1)\"."}
          value={scriptText} onChange={(e) => { setScriptText(e.target.value); setPlan(null); }}
        />
      </label>

      {plan && (
        <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" data-testid="load-plan">
          <p className="font-black">{plan.customers} customers × {plan.script.length} messages = {plan.messages} messages</p>
          <p className="mt-1 text-xs">
            Estimated AI cost <strong>{usd(plan.estimated_cost_usd)}</strong> ({usd(plan.cost_per_message_usd)} per message, {plan.cost_basis}).
            The run stops if it reaches <strong>{usd(plan.max_cost_usd)}</strong>. Daily test budget left: {usd(plan.daily_budget_left_usd)}.
          </p>
          <button className={`${btnPrimary} mt-3`} onClick={start} disabled={busy}>{busy ? "Starting…" : "Start load test"}</button>
        </div>
      )}
      <ErrorAlert message={err} />

      <div className="mt-5">
        {runs.isLoading ? <Skeleton rows={3} /> : items.length === 0 ? (
          <p className="text-xs text-slate-400">No runs yet. A scenario or load test shows up here with its report.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            {items.map((r) => (
              <li key={r.id}>
                <button className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => setOpen(r.id)}>
                  <span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{r.title}</span>
                    <span className="ml-2 text-xs text-slate-400">{fmtAgo(r.created_at)}</span>
                  </span>
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    {r.summary && <span>{usd(r.summary.cost?.total_usd)}</span>}
                    <span className={`rounded px-1.5 py-0.5 font-bold ${STATUS[r.status]}`}>{r.status}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && <ReportModal run={items.find((r) => r.id === open)} onClose={() => setOpen(null)} onChanged={refresh} />}
    </Card>
  );
}

function ReportModal({ run, onClose, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [downloaded, setDownloaded] = useState(false);
  if (!run) return null;
  const s = run.summary;

  async function download() {
    setBusy(true); setErr(null);
    try { await downloadTesterRunLog(run.id); setDownloaded(true); onChanged(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function stop() {
    setBusy(true); setErr(null);
    try { await stopTesterRun(run.id); onChanged(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <ViewModal title={run.title} subtitle={`${run.status} · ${run.id.slice(0, 8)}`} onClose={onClose}>
      {run.status === "running" && (
        <div className="space-y-3 py-2">
          <p className="text-sm text-slate-600 dark:text-slate-300">Running… the report appears when it finishes.</p>
          <button className={btnGhost} onClick={stop} disabled={busy}>Stop the run</button>
        </div>
      )}
      {s && (
        <div className="space-y-4 py-2" data-testid="run-report">
          <div className="grid grid-cols-2 gap-2">
            <Tile label="Messages" value={`${s.messages.ok} / ${s.messages.sent}`} hint={`${s.messages.errors} errors · ${s.messages.empty_replies} empty`} tone={s.messages.errors ? "warning" : undefined} />
            <Tile label="AI cost" value={usd(s.cost.total_usd)} hint={`${usd(s.cost.avg_per_customer_usd)} per customer · ${s.cost.ai_calls} AI calls`} />
            <Tile label="Reply time" value={sec(s.latency_ms.p50)} hint={`95% under ${sec(s.latency_ms.p95)} · slowest ${sec(s.latency_ms.max)}`} />
            <Tile label="Speed" value={`${s.throughput_messages_per_second}/s`} hint={`${s.customers} customers · ${s.concurrency} at once · ${s.wall_seconds} s`} />
          </div>

          {(s.issues || []).length > 0 && (
            <ul className="space-y-1 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              {s.issues.map((i) => <li key={i}>• {i}</li>)}
            </ul>
          )}

          {Object.keys(s.cost.by_model).length > 0 && (
          <div>
            <p className="mb-1 text-xs font-black uppercase tracking-wide text-slate-500">AI price by model</p>
            <table className="w-full text-xs">
              <thead><tr className="text-left text-slate-400"><th>Model</th><th>Calls</th><th>Tokens in / out</th><th>Per call</th><th className="text-right">Cost</th></tr></thead>
              <tbody>
                {Object.entries(s.cost.by_model).map(([m, v]) => (
                  <tr key={m} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-1 font-bold text-slate-700 dark:text-slate-300">{m}</td>
                    <td>{v.calls}</td>
                    <td>{v.prompt_tokens.toLocaleString()} / {v.completion_tokens.toLocaleString()}</td>
                    <td>{usd(v.avg_cost_per_call_usd)}</td>
                    <td className="text-right">{usd(v.cost_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {Object.entries(s.cost.pricing_per_1m_tokens || {}).map(([m, p]) => (
              <p key={m} className="mt-1 text-[11px] text-slate-400">{m}: ${p.input_per_1m_usd} in / ${p.output_per_1m_usd} out per 1M tokens</p>
            ))}
          </div>
          )}

          {Object.keys(s.cost.by_step).length > 0 && (
            <p className="text-xs text-slate-500">By step: {Object.entries(s.cost.by_step).map(([k, v]) => `${k} ${v.calls} calls ${usd(v.cost_usd)}`).join(" · ")}</p>
          )}
          {(s.errors || []).length > 0 && (
            <div className="text-xs">
              <p className="mb-1 font-black uppercase tracking-wide text-slate-500">Errors</p>
              {s.errors.map((e) => <p key={e.error} className="font-mono text-rose-600">{e.count}× {e.error}</p>)}
            </div>
          )}
          {(s.slowest || []).length > 0 && (
            <p className="text-xs text-slate-500">Slowest: {s.slowest.map((x) => `"${x.message}" ${sec(x.latency_ms)}`).join(" · ")}</p>
          )}
        </div>
      )}

      <div className="mt-2 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        {run.log_available && !downloaded ? (
          <>
            <button className={btnPrimary} onClick={download} disabled={busy}>Download log (once)</button>
            <p className="text-xs text-slate-500">
              The log file is deleted right after you download it. If you don't, it is deleted automatically in 1 hour from the end of the run ({fmtLeft(run.log_expires_at)}).
            </p>
          </>
        ) : (
          <p className="text-xs text-slate-400">{downloaded ? "Downloaded. The log file has been deleted from the server." : run.status === "running" ? "" : "The log is no longer available (downloaded or expired)."}</p>
        )}
        <ErrorAlert message={err} />
      </div>
    </ViewModal>
  );
}
