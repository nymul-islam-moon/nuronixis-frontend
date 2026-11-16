// Shared bits for the System Monitor tabs (N50).

export function fmtBytes(n) {
  if (n === null || n === undefined) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = Number(n);
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function fmtTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function fmtAgo(iso) {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${Math.round(s)}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

// "2h 10m left" / "45m left" / "ended" for an expiry timestamp.
export function fmtLeft(iso) {
  if (!iso) return "—";
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  if (s <= 0) return "ended";
  const h = Math.floor(s / 3600), m = Math.ceil((s % 3600) / 60);
  return h > 0 ? `${h}h ${m === 60 ? 59 : m}m left` : `${Math.max(1, m)}m left`;
}

export const STATUS_STYLE = {
  ok: { dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400", badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400", label: "Healthy" },
  warn: { dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400", badge: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400", label: "Warning" },
  down: { dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-400", badge: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400", label: "Down" },
};

export function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.warn;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export const LEVEL_STYLE = {
  error: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  critical: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  info: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

export function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <div className={`rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 sm:p-6 shadow-sm ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>}
            {subtitle && <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function Tile({ label, value, hint, tone }) {
  const color = tone ? STATUS_STYLE[tone]?.text : "text-slate-900 dark:text-white";
  return (
    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-lg font-black ${color}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

export function Bar({ parts, total }) {
  // parts: [{ label, value, className }] — 2px gap between segments, and a
  // minimum width for non-zero ones so a tiny slice (a 12 MB database on a
  // 38 GB disk) is still visible.
  return (
    <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      {parts.map((p) => (
        <div key={p.label} title={`${p.label}: ${fmtBytes(p.value)}`}
          className={p.className}
          style={{ width: `${total ? Math.min(100, (p.value / total) * 100) : 0}%`, minWidth: p.value > 0 ? 6 : 0 }} />
      ))}
    </div>
  );
}

export function Skeleton({ rows = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ))}
    </div>
  );
}

export const inputCls = "rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30";
export const btnPrimary = "inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-brand-600 disabled:opacity-50";
export const btnGhost = "inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50";
