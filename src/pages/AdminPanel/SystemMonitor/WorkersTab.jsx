import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchOpsWorkers } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { Card, Skeleton, Tile } from "./ui";

// Live view of the worker pool: is the worker alive, how many slots are busy,
// what is running right now and how long the queue waits. Polls every 3 s.
const POLL_MS = 3_000;

function fmtDuration(s) {
  if (s === null || s === undefined) return "—";
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

const STATE = {
  ok: { dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400", label: "Worker running" },
  stale: { dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400", label: "Worker not reporting" },
  down: { dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-400", label: "Worker down" },
};

export default function WorkersTab() {
  const { data, error, dataUpdatedAt, isLoading } = useQuery({
    queryKey: ["ops_workers"],
    queryFn: fetchOpsWorkers,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  useAuthGuard(error);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ago = dataUpdatedAt ? Math.max(0, Math.round((now - dataUpdatedAt) / 1000)) : null;

  if (isLoading) return <Card title="Workers"><Skeleton rows={4} /></Card>;

  if (error && !data) {
    return (
      <Card title="Workers">
        <p className="text-sm text-rose-600 dark:text-rose-400">Can't reach the API: {error.message}</p>
      </Card>
    );
  }

  const { worker, slots, queue, running } = data;
  const st = STATE[worker.state] || STATE.down;
  const allBusyAndWaiting = slots.total !== null && slots.free === 0 && queue.waiting > 0;
  const down = worker.state === "down";   // a dead worker has no free capacity

  return (
    <div className="space-y-6">
      <Card
        title="Worker pool"
        subtitle="One shared pool for every page: jobs run first come, first served."
        action={
          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 ${error ? "bg-rose-500" : "animate-ping bg-emerald-500"}`} />
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${error ? "bg-rose-500" : "bg-emerald-500"}`} />
            </span>
            {error ? "Connection lost — retrying" : `Live · updated ${ago === null ? "—" : `${ago}s ago`}`}
          </span>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-black ${st.text}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
            {st.label}
          </span>
          {worker.heartbeat_age_seconds !== null && (
            <span className="text-xs text-slate-500 dark:text-slate-400">last heartbeat {worker.heartbeat_age_seconds}s ago</span>
          )}
        </div>

        {worker.state === "down" && (
          <p className="mt-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-300">
            The worker is not running. Customer messages are not being answered until it is back
            ({queue.waiting} job{queue.waiting === 1 ? "" : "s"} waiting).
          </p>
        )}
        {worker.state === "stale" && (
          <p className="mt-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-800 dark:text-amber-300">
            The worker has not reported for {worker.heartbeat_age_seconds}s. It may be stuck or restarting.
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label="Busy now" value={slots.total === null ? `${slots.busy}` : `${slots.busy} of ${slots.total}`}
            tone={slots.total !== null && slots.busy === slots.total && slots.total > 0 ? "warn" : undefined} />
          <Tile label="Free slots" value={down || slots.free === null ? "—" : slots.free}
            hint={down ? "worker is down" : undefined}
            tone={!down && slots.free === 0 ? "warn" : undefined} />
          <Tile label="Waiting in queue" value={queue.waiting} tone={allBusyAndWaiting ? "warn" : undefined} />
          <Tile label="Oldest waiting" value={queue.waiting ? fmtDuration(queue.oldest_wait_seconds) : "—"}
            hint={queue.waiting ? "how long the longest-waiting job has waited" : "queue is empty"} />
        </div>

        {slots.total ? (
          <div className={`mt-5 ${down ? "opacity-40" : ""}`} data-testid="slot-grid">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Worker slots</p>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: Math.min(slots.total, 96) }).map((_, i) => {
                const busy = i < slots.busy;
                return (
                  <span
                    key={i}
                    data-busy={busy ? "1" : "0"}
                    title={busy ? (running[i] ? `${running[i].type}${running[i].page ? ` · ${running[i].page}` : ""}` : "Busy") : "Free"}
                    className={`h-7 w-7 rounded-lg border-2 transition-colors ${
                      busy
                        ? "border-blue-600 bg-blue-600 dark:border-blue-500 dark:bg-blue-500"
                        : "border-slate-300 bg-transparent dark:border-slate-600"
                    }`}
                  />
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-blue-600 align-middle dark:bg-blue-500" /> busy
              <span className="ml-3 mr-1 inline-block h-2.5 w-2.5 rounded-sm border-2 border-slate-300 align-middle dark:border-slate-600" /> free
              {down && <span className="ml-3 font-bold text-rose-600 dark:text-rose-400">· not available, the worker is down</span>}
            </p>
          </div>
        ) : (
          <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">Slot count unknown until the worker reports.</p>
        )}

        {allBusyAndWaiting && (
          <p className="mt-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-800 dark:text-amber-300">
            All {slots.total} workers are busy and {queue.waiting} job{queue.waiting === 1 ? " is" : "s are"} waiting, so
            replies wait their turn. If this happens often, increase SERVER_CORES (a bigger server).
          </p>
        )}
      </Card>

      <Card title="Running now" subtitle="Jobs the worker is processing at this moment.">
        {running.length === 0 ? (
          <p data-testid="idle" className="py-6 text-center text-sm text-slate-400">
            {worker.state === "down" ? "Nothing is running — the worker is down." : "Idle — no jobs running."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left">
                  <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Job</th>
                  <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Page</th>
                  <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Running for</th>
                  <th className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400">Attempt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {running.map((r) => (
                  <tr key={r.job_id}>
                    <td className="px-3 py-2">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{r.type}</p>
                      <p className="font-mono text-slate-400">{r.job_id}</p>
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{r.page || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-bold text-slate-800 dark:text-slate-200">{fmtDuration(r.running_seconds)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-600 dark:text-slate-300">{r.attempt ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
