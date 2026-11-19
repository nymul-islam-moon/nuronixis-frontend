// The three rules the system can put on a customer, each with one on/off switch:
//   slow     Slow replies — the bot answers later (15 min, then x3 each step); on by itself for noisy customers
//   stop     Stop replies — the bot is silent 10 minutes after your last message to this customer
//   waiting  Waiting for you — the bot could not help and holds until you reply (can only be turned off)

export const RULE_STYLE = {
  slow:    { short: "Slow replies", dot: "bg-amber-500", chip: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200" },
  stop:    { short: "Stopped",      dot: "bg-sky-500",   chip: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200" },
  waiting: { short: "Waiting",      dot: "bg-rose-500",  chip: "bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200" },
};

// What each rule does, in one line (shown while it is off).
const WHAT = {
  slow: "Answers a noisy customer later: 15 min, then ×3 each step.",
  stop: "Keeps the bot quiet for 10 min after your message.",
  waiting: "Starts by itself when the bot cannot help; ends when you reply.",
};

const hhmm = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "");

export const delayLabel = (minutes) => {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
};

function statusLine(rule) {
  if (!rule.on) return WHAT[rule.key];
  if (rule.key === "slow") return `Replies after ${delayLabel(rule.delay_minutes)} · step ${rule.step} of 5`;
  if (rule.key === "stop") return `Bot quiet until ${hhmm(rule.until)}`;
  return `Bot holds until you reply (at most until ${hhmm(rule.until)})`;
}

function Switch({ on, disabled, onChange, label, testId }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      onClick={() => onChange(!on)} data-testid={testId}
      className="inline-flex shrink-0 items-center disabled:cursor-not-allowed disabled:opacity-40">
      <span className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${on ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"}`}>
        <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}

// The rules panel: one row per rule — name and switch, then one short line (what it does, or how it is on and why).
export default function RulesPanel({ rules = [], setRule, busy }) {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="rules-panel">
      {rules.map((r) => (
        <li key={r.key} className="py-3 first:pt-0 last:pb-0" data-testid={`rule-${r.key}`}>
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${r.on ? RULE_STYLE[r.key].dot : "bg-slate-300 dark:bg-slate-600"}`} />
            <span className={`flex-1 text-sm font-bold ${r.on ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>
              {r.title}
            </span>
            <Switch on={r.on} label={`Turn ${r.title} ${r.on ? "off" : "on"}`}
              disabled={busy || (r.key === "waiting" && !r.on)}
              onChange={(next) => setRule(r.key, next)} testId={`rule-switch-${r.key}`} />
          </div>
          <p className={`mt-1 pl-4 text-[11px] leading-snug ${r.on ? "font-semibold text-slate-700 dark:text-slate-200" : "text-slate-400"}`}>
            {statusLine(r)}
          </p>
          {r.on && r.reason && <p className="mt-0.5 pl-4 text-[11px] leading-snug text-slate-500 dark:text-slate-400">Why: {r.reason}</p>}
        </li>
      ))}
    </ul>
  );
}
