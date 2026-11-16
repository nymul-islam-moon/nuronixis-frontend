export function Spinner({ size = "w-4 h-4", className = "" }) {
  return (
    <svg className={`animate-spin ${size} ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export function LoadingButton({ children, loading = false, disabled = false, className = "", ...props }) {
  return (
    <button
      disabled={loading || disabled}
      className={`flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {loading && <Spinner size="w-4 h-4" className="text-current" />}
      {children}
    </button>
  );
}
