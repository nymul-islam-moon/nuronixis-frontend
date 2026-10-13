import { useQuery } from "@tanstack/react-query";
import { fetchOpsHealth, fetchOpsMetrics, fetchOpsVersion } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { Card, Skeleton, StatusBadge, STATUS_STYLE, Tile, fmtBytes } from "./ui";

const LABELS = {
  api: "API", database: "Database", redis: "Redis", worker: "Worker", queue: "Queue",
  nginx: "Nginx", frontend: "Website", disk: "Disk", memory: "Memory", cpu: "CPU", containers: "Containers",
};

export default function OverviewTab({ onOpenWorkers }) {
  const health = useQuery({ queryKey: ["ops_health"], queryFn: fetchOpsHealth, refetchInterval: 15_000 });
  const metrics = useQuery({ queryKey: ["ops_metrics"], queryFn: fetchOpsMetrics, refetchInterval: 15_000 });
  const version = useQuery({ queryKey: ["ops_version"], queryFn: fetchOpsVersion, refetchInterval: 60_000 });
  useAuthGuard(health.error || metrics.error || version.error);

  const overall = health.data?.status;
  const m = metrics.data;
  const commits = version.data?.host_commits;

  return (
    <div className="space-y-6">
      <Card
        title="Health"
        subtitle="Checked every 15 seconds. Green = healthy, yellow = needs attention, red = down."
        action={overall && <StatusBadge status={overall} />}
      >
        {health.isLoading ? <Skeleton rows={4} /> : health.error ? (
          <p className="text-sm text-rose-600">{health.error.message}</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {health.data.components.map((c) => {
              const s = STATUS_STYLE[c.status] || STATUS_STYLE.warn;
              return (
                <div key={c.name} className="flex items-start gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${s.dot}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{LABELS[c.name] || c.name}</p>
                    <p className={`text-xs font-medium break-words ${c.status === "ok" ? "text-slate-500 dark:text-slate-400" : s.text}`}>{c.detail}</p>
                    {(c.name === "worker" || c.name === "queue") && onOpenWorkers && (
                      <button onClick={onOpenWorkers} className="mt-1 text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">
                        Live view →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title="Server" subtitle="Live numbers from the host.">
        {metrics.isLoading || !m ? <Skeleton rows={2} /> : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="CPU load (5 min)" value={`${m.cpu.load_5m}`} hint={`${m.cpu.cores} cores · ${Math.round(m.cpu.load_per_core * 100)}% per core`}
              tone={m.cpu.load_per_core > 1.5 ? "down" : m.cpu.load_per_core > 1 ? "warn" : undefined} />
            <Tile label="Memory available" value={fmtBytes(m.memory.available)} hint={`of ${fmtBytes(m.memory.total)}${m.memory.swap_total ? "" : " · no swap"}`}
              tone={m.memory.available_pct < 10 ? "down" : m.memory.available_pct < 20 ? "warn" : undefined} />
            <Tile label="Disk free" value={fmtBytes(m.disk.free)} hint={`${m.disk.free_pct}% of ${fmtBytes(m.disk.total)}`}
              tone={m.disk.free_pct < 10 ? "down" : m.disk.free_pct < 20 ? "warn" : undefined} />
            <Tile label="API errors (1 h)" value={`${m.api_60m.errors_5xx}`} hint={`${m.api_60m.requests} requests · ${m.api_60m.error_rate_pct}% 5xx`}
              tone={m.api_60m.errors_5xx > 0 ? "warn" : undefined} />
          </div>
        )}
      </Card>

      <Card title="Running version">
        {version.isLoading ? <Skeleton rows={1} /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
            <VersionRow name="Backend" c={commits?.backend || version.data?.backend} />
            <VersionRow name="Frontend" c={commits?.frontend} missing="Shown once the host helper is installed." />
          </div>
        )}
      </Card>
    </div>
  );
}

function VersionRow({ name, c, missing = "—" }) {
  return (
    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{name}</p>
      {c ? (
        <p className="mt-1 text-slate-800 dark:text-slate-200">
          <span className="font-mono font-bold">{c.commit}</span>
          {c.branch && <span className="ml-2 text-xs text-slate-500">({c.branch})</span>}
          {c.subject && <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">{c.subject}</span>}
        </p>
      ) : <p className="mt-1 text-xs text-slate-500">{missing}</p>}
    </div>
  );
}
