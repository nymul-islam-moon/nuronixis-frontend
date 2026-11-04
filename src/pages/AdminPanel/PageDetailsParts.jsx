

export const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

export function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtBdt(v) {
  return v == null ? "—" : `${Number(v).toLocaleString("en-BD", { minimumFractionDigits: 2 })} BDT`;
}

export function fmtN(v) {
  return (v ?? 0).toLocaleString("en-BD");
}

export function fmtTs(unix) {
  if (!unix) return "—";
  return new Date(unix * 1000).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function MetaBadge({ connected }) {
  return connected ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
      Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
      Pending
    </span>
  );
}

export function SubStatePill({ state }) {
  const styles = {
    active: "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300",
    grace: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300",
    halted: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${styles[state] || "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"}`}>
      {state ?? "None"}
    </span>
  );
}

export function StatBox({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value ?? "—"}</p>
    </div>
  );
}