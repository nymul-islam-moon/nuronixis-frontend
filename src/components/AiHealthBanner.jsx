import { Link } from "react-router-dom";
import { useAiHealth } from "../hooks/useAiHealth";
import { ago } from "../pages/AdminPanel/AiApi/statusMeta";

const WORDS = {
  down: "AI is not working",
  warning: "AI is having trouble",
  not_configured: "No AI key is active",
  unknown: "AI key not checked yet",
};
const TONE = {
  down: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300",
  not_configured: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300",
  warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
  unknown: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300",
};

// Admin dashboard: red when the AI cannot answer customers (Pages and subscriptions still look fine), green when it works.
export default function AiHealthBanner() {
  const { data: h } = useAiHealth();
  if (!h) return null;

  if (h.state === "ok") {
    return (
      <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400" data-testid="ai-health-ok">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        AI API working · {h.label} (…{h.key_hint}) · checked {ago(h.last_checked_at || h.last_ok_at)}
      </p>
    );
  }
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 ${TONE[h.state] || TONE.warning}`} role="alert" data-testid="ai-health-banner">
      <div className="min-w-0">
        <p className="text-sm font-black">{WORDS[h.state] || "AI problem"}</p>
        <p className="mt-0.5 text-xs font-medium">
          {h.message}
          {h.since ? ` Since ${ago(h.since)}.` : ""}
          {h.failed_last_hour ? ` ${h.failed_last_hour} AI call${h.failed_last_hour === 1 ? "" : "s"} failed in the last hour.` : ""}
          {h.state === "down" || h.state === "not_configured" ? " Customers get fallback replies until this is fixed." : ""}
        </p>
      </div>
      <Link to="/console/ai-api" className="shrink-0 inline-flex items-center justify-center rounded-2xl bg-white/70 px-4 py-2 text-xs font-extrabold hover:bg-white dark:bg-slate-800 dark:hover:bg-slate-700" data-testid="ai-health-open">
        Open AI API
      </Link>
    </div>
  );
}
