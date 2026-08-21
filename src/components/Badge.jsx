export function Badge({ label, status = "default", variant = "pill", animated = false }) {
  const statusClasses = {
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50",
    warning: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50",
    error: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/50",
    info: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/50",
    default: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700",
  };

  const baseClass = statusClasses[status] || statusClasses.default;

  const variantClasses = {
    pill: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold",
    chip: "inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full capitalize",
    badge: "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
  };

  return (
    <span className={`${variantClasses[variant]} ${baseClass}`}>
      {animated && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {label}
    </span>
  );
}

export function StatusBadge({ value, statusMap }) {
  const status = statusMap[value];
  if (!status) return null;
  return <Badge label={status.label} status={status.status} animated={status.animated} />;
}
