export function Card({ children, className = "", variant = "default" }) {
  const variantClasses = {
    default: "rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 md:p-6",
    minimal: "rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-white/[0.02]",
    accent: "rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-800 dark:bg-brand-500/10",
    info: "p-4 rounded-2xl bg-slate-50/60 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800/80",
  };

  return (
    <div className={`${variantClasses[variant]} ${className}`}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, dot = null, loading = false, icon = null }) {
  return (
    <Card>
      <div className="flex items-center gap-3 mb-3">
        {icon && (
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400">
            {icon}
          </div>
        )}
        <h3 className="text-sm font-semibold text-gray-700 dark:text-white/80">{label}</h3>
      </div>
      <div className="flex items-center gap-2">
        <p className="text-2xl font-bold text-gray-800 dark:text-white/90">
          {loading ? (
            <span className="inline-block w-8 h-6 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          ) : (
            value ?? 0
          )}
        </p>
        {dot && !loading && (
          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
        )}
      </div>
    </Card>
  );
}

export function InfoField({ label, value, loading = false }) {
  return (
    <Card variant="info">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">{label}</p>
      {loading ? (
        <div className="h-5 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <p className="text-sm font-medium text-slate-900 dark:text-white break-all">{value || "—"}</p>
      )}
    </Card>
  );
}
