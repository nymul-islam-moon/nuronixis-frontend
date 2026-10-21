import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchOpsStorage, startOpsCleanup, updateOpsSettings } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { ConfirmModal } from "../../../components/Modal";
import { ErrorAlert, SuccessAlert } from "../../../components/Alert";
import { Bar, Card, Skeleton, Tile, btnGhost, btnPrimary, fmtAgo, fmtBytes, fmtTime, inputCls } from "./ui";

const INSTALL_CMD = "cd ~/apps/nuronixis-backend && bash scripts/ops/install_host_agent.sh";

export default function StorageTab() {
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["ops_storage"],
    queryFn: fetchOpsStorage,
    // Poll faster while a cleanup is waiting for the host helper.
    refetchInterval: (q) => (q.state.data?.cleanup?.pending ? 5_000 : 30_000),
  });
  useAuthGuard(error);

  async function runCleanup() {
    setBusy(true); setErr(null); setMsg(null);
    try {
      const res = await startOpsCleanup();
      setMsg(res.message);
      setConfirm(false);
      qc.invalidateQueries({ queryKey: ["ops_storage"] });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <Card title="Storage"><Skeleton rows={5} /></Card>;
  if (error) return <Card title="Storage"><p className="text-sm text-rose-600">{error.message}</p></Card>;

  const { disk, breakdown: b, budget, cleanup, host_agent: agent, maintenance } = data;
  const docker = b.docker || {};
  // Deep, clearly different hues — each validated (color-blind + normal vision
  // + contrast) as a set, with its own lighter step for dark mode. Keep this
  // order: re-ordering can put red next to green.
  const parts = [
    { label: "Database", value: b.database_bytes || 0, className: "bg-[#ea580c] dark:bg-[#dc5f14]" },
    { label: "Media", value: b.media_bytes || 0, className: "bg-[#7e22ce] dark:bg-[#8b5cf6]" },
    { label: "System logs", value: b.system_logs_bytes || 0, className: "bg-[#15803d] dark:bg-[#16a34a]" },
    { label: "Page messages", value: b.page_messages_bytes || 0, className: "bg-[#1d4ed8] dark:bg-[#3b82f6]" },
    { label: "Docker images", value: docker.images?.size_bytes || 0, className: "bg-[#be123c] dark:bg-[#e8466a]" },
    { label: "Build cache", value: docker.build_cache?.size_bytes || 0, className: "bg-[#b7791f] dark:bg-[#b8860b]" },
  ];
  const known = parts.reduce((s, p) => s + p.value, 0);
  const other = Math.max(0, disk.used - known);

  return (
    <div className="space-y-6">
      <Card title="Disk" subtitle={`${fmtBytes(disk.used)} used of ${fmtBytes(disk.total)} · ${fmtBytes(disk.free)} free (${disk.free_pct}%)`}>
        <Bar total={disk.total} parts={[...parts, { label: "Other (system, OS)", value: other, className: "bg-slate-300 dark:bg-slate-600" }]} />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {parts.map((p) => (
            <div key={p.label} className="flex items-center gap-2 text-xs">
              <span className={`h-2.5 w-2.5 rounded-sm ${p.className}`} />
              <span className="text-slate-600 dark:text-slate-300">{p.label}</span>
              <span className="ml-auto font-bold text-slate-900 dark:text-white">{p.label.startsWith("Docker") || p.label === "Build cache" ? (b.docker ? fmtBytes(p.value) : "—") : fmtBytes(p.value)}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" />
            <span className="text-slate-600 dark:text-slate-300">Other (system, OS)</span>
            <span className="ml-auto font-bold text-slate-900 dark:text-white">{fmtBytes(other)}</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Docker container logs: {data.container_logs}.</p>
      </Card>

      <Card
        title="Clean up"
        subtitle="Removes unused Docker build cache, dangling images and logs past their keep time. Never touches the database, Redis, media, running containers or .env."
        action={
          <button className={btnPrimary} onClick={() => { setErr(null); setConfirm(true); }} disabled={cleanup.pending}>
            {cleanup.pending ? "Cleaning…" : "Clean up"}
          </button>
        }
      >
        <SuccessAlert message={msg} className="mb-3" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Tile label="Can be freed" value={data.reclaimable_bytes === null ? "—" : fmtBytes(data.reclaimable_bytes)}
            hint={data.reclaimable_bytes === null ? "needs the host helper" : "build cache + unused images"} />
          <Tile label="Host helper" value={{ ok: "Running", stale: "Not reporting", not_installed: "Not installed" }[agent.state]}
            hint={agent.age_seconds !== null ? `last report ${agent.age_seconds}s ago` : "runs the Docker cleanup"}
            tone={agent.state === "ok" ? "ok" : "warn"} />
          <Tile label="Last cleanup" value={cleanup.last_result ? fmtBytes(cleanup.last_result.freed_bytes) : "—"}
            hint={cleanup.last_result ? `${cleanup.last_result.ok ? "freed" : "failed"} · ${fmtAgo(cleanup.last_result.finished_at)}` : "never"}
            tone={cleanup.last_result && !cleanup.last_result.ok ? "down" : undefined} />
        </div>
        {agent.state !== "ok" && (
          <div className="mt-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            <p className="font-bold">The host helper is {agent.state === "stale" ? "not reporting" : "not installed"} on the server.</p>
            <p className="mt-1">Without it, Docker usage and the Docker part of Clean up are not available. Install once over SSH:</p>
            <code className="mt-2 block break-all rounded-lg bg-white/70 dark:bg-slate-900 px-3 py-2 font-mono text-[11px] text-slate-800 dark:text-slate-200">{INSTALL_CMD}</code>
          </div>
        )}
        {cleanup.history?.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">History</p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {cleanup.history.map((h) => (
                <li key={h.id} className="flex justify-between py-1.5">
                  <span className="text-slate-600 dark:text-slate-300">{fmtTime(h.finished_at)}</span>
                  <span className={h.ok ? "font-bold text-slate-900 dark:text-white" : "font-bold text-rose-600"}>{h.ok ? `${fmtBytes(h.freed_bytes)} freed` : "failed"}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <BudgetCard budget={budget} maintenance={maintenance} />

      <ConfirmModal
        isOpen={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={runCleanup}
        title="Clean up the server?"
        subtitle="Safe: no data is deleted"
        message="Deletes unused Docker build cache, dangling images and logs older than their keep time. The database, Redis, media, running containers and .env are never touched. The next deploy build may take a little longer."
        confirmText="Clean up"
        loadingText="Starting…"
        tone="warning"
        loading={busy}
        error={err}
      />
    </div>
  );
}

function BudgetCard({ budget, maintenance }) {
  const qc = useQueryClient();
  const [pct, setPct] = useState(budget.percent);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => setPct(budget.percent), [budget.percent]);

  async function save(e) {
    e.preventDefault();
    setSaving(true); setMsg(null); setErr(null);
    try {
      const res = await updateOpsSettings({ log_budget_percent: Number(pct) });
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ["ops_storage"] });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      title="Log budget"
      subtitle={`Logs may use ${budget.percent}% of the disk (min ${fmtBytes(budget.min_bytes)}): 30% for system logs (last ${budget.system_window_hours} h), 70% for page messages (today + yesterday, reset at 12 AM). Below ${budget.free_disk_guard_pct}% free disk, logs shrink first.`}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Tile label="Budget" value={fmtBytes(budget.total_bytes)} hint={`${fmtBytes(budget.used_bytes)} used`} />
        <Tile label="System logs" value={fmtBytes(budget.system_used_bytes)} hint={`limit ${fmtBytes(budget.system_limit_bytes)}`}
          tone={budget.system_used_bytes > budget.system_limit_bytes ? "warn" : undefined} />
        <Tile label="Page messages" value={fmtBytes(budget.pages_used_bytes)} hint={`limit ${fmtBytes(budget.pages_limit_bytes)}`}
          tone={budget.pages_used_bytes > budget.pages_limit_bytes ? "warn" : undefined} />
      </div>
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Budget (% of disk)
          <input type="number" min="1" max="30" step="0.5" value={pct} onChange={(e) => setPct(e.target.value)} className={`${inputCls} mt-1 block w-32`} />
        </label>
        <button type="submit" className={btnGhost} disabled={saving || Number(pct) === budget.percent}>{saving ? "Saving…" : "Save"}</button>
      </form>
      <SuccessAlert message={msg} className="mt-3" />
      <ErrorAlert message={err} className="mt-3" />
      {maintenance && (
        <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Last automatic clean-up {fmtAgo(maintenance.ran_at)} · freed {fmtBytes(maintenance.freed_bytes)}
          {maintenance.warnings?.map((w) => (
            <p key={w} className="mt-1 font-bold text-amber-600 dark:text-amber-400">⚠️ {w}</p>
          ))}
        </div>
      )}
    </Card>
  );
}
