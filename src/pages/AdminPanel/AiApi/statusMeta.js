// How each key status looks. Full class strings so Tailwind keeps them.
const TONES = {
  emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  rose: "bg-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

export const STATUS = {
  working: { label: "Working", tone: TONES.emerald },
  unknown: { label: "Not checked", tone: TONES.slate },
  invalid_key: { label: "Invalid key", tone: TONES.rose },
  no_credit: { label: "No credit", tone: TONES.rose },
  rate_limited: { label: "Rate limited", tone: TONES.amber },
  provider_down: { label: "OpenAI unreachable", tone: TONES.amber },
  other: { label: "Error", tone: TONES.amber },
};

export const statusOf = (s) => STATUS[s] || STATUS.other;

export function ago(iso) {
  if (!iso) return "never";
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  return `${Math.floor(sec / 86400)} d ago`;
}
