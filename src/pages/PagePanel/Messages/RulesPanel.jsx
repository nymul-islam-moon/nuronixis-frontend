// The three rules the system can put on a customer, each with an on/off switch:
//   slow     Slow replies — the bot answers later (15 min, then x3 each step); on by itself for noisy customers
//   stop     Stop replies — the bot is silent 10 minutes after your last message to this customer
//   waiting  Waiting for you — the bot could not help and holds until you reply (can only be turned off)

export const RULE_STYLE = {
  slow:    { short: "Slow replies", chip: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200" },
  stop:    { short: "Stopped",      chip: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200" },
  waiting: { short: "Waiting",      chip: "bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200" },
};

const time = (iso) => (iso ? new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

export const delayLabel = (minutes) => {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
};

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

function status(rule) {
  if (!rule.on) return "Off";
  if (rule.key === "slow") return `Step ${rule.step} · answers after ${delayLabel(rule.delay_minutes)}`;
  if (rule.until) return `On until ${time(rule.until)}`;
  return "On";
}

// Top bar, next to the customer's name: one chip per rule that is on, with its switch.
export function RuleChips({ rules = [], setRule, busy }) {
  const on = rules.filter((r) => r.on);
  if (!on.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="rule-chips">
      {on.map((r) => (
        <span key={r.key} className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-bold ${RULE_STYLE[r.key].chip}`}
          data-testid={`rule-chip-${r.key}`}>
          {RULE_STYLE[r.key].short}
          <Switch on label={`Turn ${r.title} off`} disabled={busy} onChange={() => setRule(r.key, false)} testId={`chip-switch-${r.key}`} />
        </span>
      ))}
    </div>
  );
}

// The rules panel: all three rules, why they are on, and a switch for each.
export default function RulesPanel({ rules = [], setRule, busy }) {
  return (
    <div className="space-y-2" data-testid="rules-panel">
      <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Rules for this customer</h2>
      {rules.map((r) => (
        <div key={r.key} data-testid={`rule-${r.key}`}
          className={`rounded-2xl border p-3 ${r.on ? "border-brand-200 bg-brand-50/50 dark:border-brand-500/30 dark:bg-brand-500/5" : "border-slate-200 dark:border-slate-800"}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</span>
            <Switch on={r.on} label={`${r.title} ${r.on ? "off" : "on"}`}
              disabled={busy || (r.key === "waiting" && !r.on)}
              onChange={(next) => setRule(r.key, next)} testId={`rule-switch-${r.key}`} />
          </div>
          <p className={`mt-1 text-[11px] font-semibold ${r.on ? "text-brand-700 dark:text-brand-300" : "text-slate-400"}`}>{status(r)}</p>
          {r.on && r.reason && <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">Why: {r.reason}</p>}
          <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{r.detail}</p>
        </div>
      ))}
    </div>
  );
}
