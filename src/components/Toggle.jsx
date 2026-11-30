// The one on/off switch. Same size and look everywhere, announced as a switch to screen readers.
// tone "danger" turns it red when on (used for the delete permission).

export default function Toggle({ checked, onChange, disabled, label, title, testId, tone = "brand" }) {
  const on = tone === "danger" ? "bg-rose-500" : "bg-brand-600";
  return (
    <button type="button" role="switch" aria-checked={!!checked} aria-label={label} title={title} disabled={disabled}
      onClick={() => onChange(!checked)} data-testid={testId}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-50 ${checked ? on : "bg-slate-300 dark:bg-slate-600"}`}>
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? "translate-x-[22px]" : "translate-x-0.5"}`} />
    </button>
  );
}
