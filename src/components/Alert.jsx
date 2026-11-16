export function ErrorAlert({ message, className = "" }) {
  if (!message) return null;
  return (
    <div className={`rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-700 dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300 ${className}`}>
      {message}
    </div>
  );
}

export function SuccessAlert({ message, className = "" }) {
  if (!message) return null;
  return (
    <div className={`rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300 ${className}`}>
      {message}
    </div>
  );
}

export function InfoAlert({ message, className = "" }) {
  if (!message) return null;
  return (
    <div className={`rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-700 dark:border-blue-800/50 dark:bg-blue-950/40 dark:text-blue-300 ${className}`}>
      {message}
    </div>
  );
}
