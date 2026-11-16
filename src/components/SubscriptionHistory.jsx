import { useState } from "react";

/**
 * Period-grouped subscription history — shared by the admin panel and the
 * page-owner panel.
 *
 * History is grouped BY PLAN, not flat chronological: each period the page
 * bought is one collapsible block, and the top-ups applied during that plan
 * are nested underneath it. That way "what the plan gave" reads separately
 * from "what was added on top" and "what was actually used".
 *
 * The two panels pass the same payload shape; the admin view just renders a
 * page picker above this component.
 */

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function fmtN(v) {
  return (v ?? 0).toLocaleString("en-BD");
}

function Row({ label, messages, slots, tone = "default", note, date }) {
  const toneCls = {
    default: "text-slate-700 dark:text-slate-300",
    grant: "text-slate-900 dark:text-white font-semibold",
    topup: "text-indigo-600 dark:text-indigo-400",
    used: "text-slate-500 dark:text-slate-400",
    refund: "text-emerald-600 dark:text-emerald-400",
    total: "text-slate-900 dark:text-white font-semibold",
    forfeit: "text-rose-600 dark:text-rose-400",
  }[tone];

  return (
    <div className="flex items-center gap-3 py-1.5 text-sm">
      <div className={`flex-1 min-w-0 ${toneCls}`}>
        <span className="truncate">{label}</span>
        {date && <span className="ml-2 text-xs text-slate-400 dark:text-slate-500">{fmtDate(date)}</span>}
        {note && <span className="ml-2 text-xs text-slate-400 dark:text-slate-500 italic">“{note}”</span>}
      </div>
      <div className={`w-28 text-right tabular-nums ${toneCls}`}>
        {messages == null ? "" : `${messages} msg`}
      </div>
      <div className={`w-28 text-right tabular-nums ${toneCls}`}>
        {slots == null ? "" : `${slots} products`}
      </div>
    </div>
  );
}

// Real product-table breakdown for the current period — distinct from the
// "Messages"/"Products" columns above, which are entitlement-LEDGER
// arithmetic (slots granted/used), not a live read of the products table.
// The two can legitimately disagree (a product stuck in "processing", one
// that failed enrichment and never went live, etc.) — this block shows
// what's actually on the page right now, not just billing bookkeeping.
const STATUS_META = {
  live:       { label: "Live",       tone: "text-emerald-600 dark:text-emerald-400" },
  processing: { label: "Processing", tone: "text-amber-600 dark:text-amber-400" },
  submitted:  { label: "Submitted",  tone: "text-amber-600 dark:text-amber-400" },
  pending:    { label: "Pending",    tone: "text-slate-500 dark:text-slate-400" },
  failed:     { label: "Failed",     tone: "text-rose-600 dark:text-rose-400" },
  rejected:   { label: "Rejected",   tone: "text-rose-600 dark:text-rose-400" },
};

function ProductStatusBlock({ status }) {
  const total = status.total ?? 0;
  return (
    <div className="mt-3 pt-3 border-t border-dashed border-slate-200 dark:border-slate-800">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
        Real Product Status (from the catalog, not the billing ledger)
      </p>
      {total === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No products uploaded yet.</p>
      ) : (
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span className="text-slate-700 dark:text-slate-300 font-semibold">{fmtN(total)} total</span>
          {Object.entries(STATUS_META).map(([key, meta]) => {
            const count = status[key] ?? 0;
            if (count === 0) return null;
            return (
              <span key={key} className={meta.tone}>
                {fmtN(count)} {meta.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PeriodBlock({ period, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const isActive = period.status === "active";
  const msg = period.messages || {};
  const slot = period.product_slots || {};

  // Top-ups arrive as one ledger row per kind; pair them up by timestamp so a
  // single top-up that added both shows as one line.
  const topupsByTime = {};
  (period.topups || []).forEach((t) => {
    const k = `${t.created_at}|${t.note || ""}`;
    if (!topupsByTime[k]) {
      topupsByTime[k] = { created_at: t.created_at, note: t.note, messages: 0, slots: 0 };
    }
    if (t.kind === "message") topupsByTime[k].messages += t.amount;
    else topupsByTime[k].slots += t.amount;
  });
  const topups = Object.values(topupsByTime);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-900/80 transition-colors"
      >
        <span className={`text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}>▶</span>
        <span className="font-semibold text-slate-900 dark:text-white">
          {period.pack_name || period.pack_code || "Plan"}
        </span>
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {fmtDate(period.starts_at)} → {fmtDate(period.ends_at)}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {isActive && period.days_remaining != null && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {period.days_remaining} day(s) left
            </span>
          )}
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
              isActive
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                : "bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20"
            }`}
          >
            {isActive ? "ACTIVE" : "EXPIRED"}
          </span>
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-200/60 dark:border-slate-800">
          <div className="flex items-center gap-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            <div className="flex-1">Entry</div>
            <div className="w-28 text-right">Messages</div>
            <div className="w-28 text-right">Products</div>
          </div>

          <Row label="Granted at purchase" messages={fmtN(msg.granted)} slots={fmtN(slot.granted)} tone="grant" />

          {topups.map((t, i) => (
            <Row
              key={i}
              label="Top-up"
              date={t.created_at}
              note={t.note}
              messages={t.messages ? `+${fmtN(t.messages)}` : null}
              slots={t.slots ? `+${fmtN(t.slots)}` : null}
              tone="topup"
            />
          ))}

          {(msg.refunded > 0 || slot.refunded > 0) && (
            <Row
              label="Refunded (failed products)"
              messages={msg.refunded ? `+${fmtN(msg.refunded)}` : null}
              slots={slot.refunded ? `+${fmtN(slot.refunded)}` : null}
              tone="refund"
            />
          )}

          <div className="my-2 border-t border-dashed border-slate-200 dark:border-slate-800" />

          <Row label="Total provided" messages={fmtN(msg.provided)} slots={fmtN(slot.provided)} tone="total" />
          <Row label="Used" messages={fmtN(msg.used)} slots={fmtN(slot.used)} tone="used" />
          <Row
            label={period.forfeited ? "Forfeited at expiry" : "Remaining"}
            messages={fmtN(msg.remaining)}
            slots={fmtN(slot.remaining)}
            tone={period.forfeited ? "forfeit" : "total"}
          />

          {period.forfeited && (
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
              Unused balance does not carry over — each new plan starts fresh.
            </p>
          )}

          {period.product_status && <ProductStatusBlock status={period.product_status} />}
        </div>
      )}
    </div>
  );
}

export default function SubscriptionHistory({ data, isLoading, isError, emptyLabel }) {
  if (isLoading) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-6">Loading history…</p>;
  }
  if (isError) {
    return <p className="text-sm text-rose-600 dark:text-rose-400 py-6">Could not load subscription history.</p>;
  }

  const periods = data?.periods || [];
  if (periods.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
        {emptyLabel || "No subscription history yet."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {periods.map((p, i) => (
        <PeriodBlock key={p.id} period={p} defaultOpen={i === 0} />
      ))}
    </div>
  );
}
