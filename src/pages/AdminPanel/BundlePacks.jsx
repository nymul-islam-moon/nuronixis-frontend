import CatalogPage, { fmtNumber } from "../../components/CatalogPage";
import { bundlePackApi, fetchPlanCostPreview, fetchMessageSuggestion, fetchServerConfig } from "../../api";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

// Phase 2 (subscription cost fix): per-unit costs are no longer hardcoded
// guesses. They come live from /api/admin/server-config — cost_per_product_bdt
// is storage (server_capacity_service.py) + LLM enrichment cost
// (product_cost_service.py) combined; cost_per_message_bdt is the real
// worst-case LLM cost for the bounded message pipeline (message_cost_
// service.py). All three are real, bounded numbers, not guesses.

// Worker Weight is capped at total_workers (server capacity) — a plan can't
// need more workers than the server has, or it can never be assigned to a
// page (server_capacity_service blocks assignment once page_slots hits 0).
const buildFields = (totalWorkers) => [
  { name: "name",          label: "Display Name",               type: "text",     required: true, placeholder: "Starter" },
  { name: "price_bdt",     label: "Price (BDT)",                type: "number",   required: true, hint: "Whole BDT, no cents. Example: 6000 for ৳6,000.", placeholder: "6000" },
  { name: "duration_days", label: "Duration (days)",            type: "number",   required: true, hint: "Server access days granted by this package.", placeholder: "30" },
  { name: "base_messages", label: "Base Messages",              type: "number",   required: true, hint: "Messages granted when all product slots are taken.", placeholder: "10000" },
  { name: "max_products",  label: "Max Products (slider max)",  type: "number",   required: true, hint: "Upper bound of the product slider on the purchase page.", placeholder: "100" },
  { name: "worker_weight", label: "Worker Weight",              type: "number",   required: true, hint: `Workers a page on this plan gets when busy (fair-share, not a fixed reservation). Higher = more pages fit fewer at once; lower = fewer pages max but each gets less priority under contention.${totalWorkers ? ` Max ${fmtNumber(totalWorkers)} (server's total workers).` : ""}`, placeholder: "1", default: 1, max: totalWorkers },
  { name: "sort_order",    label: "Display Order",              type: "number",   hint: "Lower shows first on the purchase page.", placeholder: "1" },
  { name: "is_active",     label: "Active (visible to buyers)", type: "toggle",   default: true },
  { name: "description",   label: "Description",                type: "textarea" },
];

// Slider range: min messages = base_messages (slider at max_products, no bonus),
// max messages = base_messages + max_products * msg_per_skipped_product.
const messageRange = (r) => {
  const min = r.base_messages;
  const max = r.base_messages + r.max_products * r.msg_per_skipped_product;
  return min === max ? fmtNumber(min) : `${fmtNumber(min)} – ${fmtNumber(max)}`;
};

// Cost per message at both slider extremes. Cheaper end = at slider min (0 products).
const costPerMsgRange = (r) => {
  const maxMsg = r.base_messages + r.max_products * r.msg_per_skipped_product;
  const minMsg = r.base_messages;
  const cheap = maxMsg > 0 ? (r.price_bdt / maxMsg).toFixed(2) : "—";
  const dear  = minMsg > 0 ? (r.price_bdt / minMsg).toFixed(2) : "—";
  return cheap === dear ? `৳${cheap}` : `৳${cheap} – ৳${dear}`;
};

const COLUMNS = [
  { label: "Name", render: (r) => (
      <div>
        <span className="text-sm font-medium text-gray-800 dark:text-white/90">{r.name}</span>
        <code className="block text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">{r.code}</code>
      </div>
    ) },
  { label: "Price",     render: (r) => <span className="text-sm font-medium text-gray-800 dark:text-white/90">৳{fmtNumber(r.price_bdt)}</span> },
  { label: "Duration",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{r.duration_days} days</span> },
  { label: "Products",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">up to {fmtNumber(r.max_products)}</span> },
  { label: "Messages",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{messageRange(r)}</span> },
  { label: "Cost/msg",  render: (r) => <span className="text-sm text-gray-500 dark:text-gray-400">{costPerMsgRange(r)}</span> },
  { label: "Visibility", render: (r) => r.is_active ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 dark:bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-700 dark:text-green-400">
        🌍 Public (Home page)
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-400">
        👁️ Hidden
      </span>
    ) },
  { label: "Server Capacity", render: (r) => <CapacityBadge pack={r} /> },
  { label: "Worker Slots", render: (r) => <WorkerSlotBadge pack={r} /> },
  { label: "Total Worker Demand", render: (r) => <WorkerDemandBadge pack={r} /> },
  { label: "Profitability", render: (r) => <ProfitBadge pack={r} /> },
];

// Combined worst-case cost/profit verdict (plan_cost_service) — the piece
// that was missing entirely before: message + product enrichment + storage
// + worker-share cost, checked against price_bdt. Worker-share cost in
// particular can dominate a plan's total cost and was never shown anywhere.
function ProfitBadge({ pack }) {
  if (!pack.cost_configured) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
        ⚠️ Server not configured
      </span>
    );
  }
  const title =
    `Worst-case cost: ৳${(pack.cost_total_bdt ?? 0).toFixed(2)} ` +
    `(msg ৳${(pack.cost_message_bdt ?? 0).toFixed(2)}, product ৳${(pack.cost_product_bdt ?? 0).toFixed(2)}, ` +
    `storage ৳${(pack.cost_storage_bdt ?? 0).toFixed(4)}, worker ৳${(pack.cost_worker_bdt ?? 0).toFixed(2)}) ` +
    `vs price ৳${fmtNumber(pack.price_bdt)} — profit ৳${(pack.cost_profit_bdt ?? 0).toFixed(2)} (${pack.cost_margin_pct ?? "—"}% margin).` +
    (pack.cost_message ? ` ${pack.cost_message}` : "");

  if (pack.cost_verdict === "losing") {
    return (
      <span title={title} className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400">
        🔴 Losing ৳{Math.abs(pack.cost_profit_bdt ?? 0).toFixed(0)}
      </span>
    );
  }
  if (pack.cost_verdict === "thin") {
    return (
      <span title={title} className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
        ⚠️ Thin {pack.cost_margin_pct}%
      </span>
    );
  }
  return (
    <span title={title} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
      ✅ {pack.cost_margin_pct}% margin
    </span>
  );
}

// Phase 3 (server/subscription capacity link) — live status against the
// current server config. Red when the plan can't be activated again right
// now; the message names exactly what to do (update Server Settings).
function CapacityBadge({ pack }) {
  if (!pack.capacity_configured) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
        ⚠️ No server configured
      </span>
    );
  }
  if (pack.capacity_activatable_now === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gray-50 dark:bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-500 dark:text-gray-400">
        Messages-only — no limit
      </span>
    );
  }
  if (pack.capacity_blocked) {
    return (
      <span
        title={pack.capacity_message || "Server limit reached"}
        className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400"
      >
        🔴 Limit reached
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
      ✅ {fmtNumber(pack.capacity_activatable_now)} activatable now
    </span>
  );
}

// Worker-allocation redesign — sell-side ceiling only, never live dispatch.
// floor(total_workers / worker_weight) pages of this tier can exist at once
// in the worst case (everyone simultaneously maxed out); this badge shows
// how full that ceiling is right now.
function WorkerSlotBadge({ pack }) {
  if (!pack.worker_room_configured) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
        ⚠️ No worker room set
      </span>
    );
  }
  if (pack.worker_slots_blocked) {
    return (
      <span
        title={pack.worker_slots_message || "Worker slot ceiling reached"}
        className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400"
      >
        🔴 {fmtNumber(pack.worker_slots_used)}/{fmtNumber(pack.worker_page_slots)} full
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
      ✅ {fmtNumber(pack.worker_slots_used)}/{fmtNumber(pack.worker_page_slots)} used
    </span>
  );
}

// Global sell-side check — unlike Worker Slots (this tier alone), this is
// the combined worker_weight already committed across EVERY plan tier plus
// this one, vs. the server's total_workers. Two tiers can each look fine
// individually while their combined worst-case demand doesn't fit.
function WorkerDemandBadge({ pack }) {
  if (pack.worker_demand_total == null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
        ⚠️ No worker room set
      </span>
    );
  }
  if (pack.worker_demand_blocked) {
    return (
      <span
        title={pack.worker_demand_message || "Combined worker demand exceeds server total"}
        className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400"
      >
        🔴 {fmtNumber(pack.worker_demand_projected)}/{fmtNumber(pack.worker_demand_total)} over
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
      ✅ {fmtNumber(pack.worker_demand_projected)}/{fmtNumber(pack.worker_demand_total)}
    </span>
  );
}

/* ── Real-time profit calculator ──
   Calls the backend's plan_cost_service directly (message + product
   enrichment + storage + worker-share cost, worst-case) instead of
   recomputing cost in JS — worker-share cost in particular can dominate a
   plan's total cost (e.g. a high worker_weight claiming most of the server's
   worker room) and has no equivalent client-side formula worth duplicating. */
// Compact hint rendered right after the form fields (before the fuller
// Profit Calculator below) — deliberately NOT automatic. The admin supplies
// expected customers/day (only they can judge that, from the page's own
// follower count / ad spend); this multiplies it by Duration (days) x one
// real logged conversation's message count. See
// plan_cost_service.suggest_base_messages for why this isn't a platform-wide
// standard yet (one sample logged so far).
function MessageSuggestionHint({ form, setFormValues }) {
  const [customersPerDay, setCustomersPerDay] = useState("5");
  const [suggestion, setSuggestion] = useState(null);
  const duration = parseInt(form.duration_days, 10) || 0;

  useEffect(() => {
    const cpd = parseInt(customersPerDay, 10) || 0;
    if (!cpd || !duration) {
      setSuggestion(null);
      return;
    }
    let cancelled = false;
    const handle = setTimeout(() => {
      fetchMessageSuggestion({ customersPerDay: cpd, durationDays: duration })
        .then((data) => { if (!cancelled) setSuggestion(data); })
        .catch(() => { if (!cancelled) setSuggestion(null); });
    }, 350);
    return () => { cancelled = true; clearTimeout(handle); };
  }, [customersPerDay, duration]);

  if (!duration) return null;

  return (
    <div className="-mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-brand-50 dark:bg-brand-500/10 px-3 py-2">
      <span className="text-xs text-brand-700 dark:text-brand-300 whitespace-nowrap">💡 For {duration} days,</span>
      <input
        type="number" min="0"
        value={customersPerDay}
        onChange={(e) => setCustomersPerDay(e.target.value)}
        className="h-7 w-14 rounded-md border border-brand-200 dark:border-brand-800 bg-white dark:bg-gray-900 px-1.5 text-xs text-gray-800 dark:text-white/90 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
      />
      <span className="text-xs text-brand-700 dark:text-brand-300 whitespace-nowrap">customers/day ≈</span>
      {suggestion ? (
        <>
          <span className="text-xs font-semibold text-brand-800 dark:text-brand-200 whitespace-nowrap">
            {fmtNumber(suggestion.suggested_messages)} messages
          </span>
          <button
            type="button"
            onClick={() => setFormValues({ base_messages: String(suggestion.suggested_messages) })}
            className="h-7 px-2.5 rounded-md bg-brand-500 text-[11px] font-medium text-white hover:bg-brand-600 transition-colors whitespace-nowrap"
          >
            Apply
          </button>
          <span
            title={suggestion.note}
            className="text-[11px] text-brand-500/70 dark:text-brand-400/70 cursor-help whitespace-nowrap"
          >
            ⓘ single-sample estimate
          </span>
        </>
      ) : (
        <span className="text-xs text-brand-400 dark:text-brand-500">—</span>
      )}
    </div>
  );
}

function PackCalculator({ form, setFormValues }) {
  const [targetMargin, setTargetMargin] = useState("70");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const products = parseInt(form.max_products, 10) || 0;
  const messages = parseInt(form.base_messages, 10) || 0;
  const price = parseInt(form.price_bdt, 10) || 0;
  const duration = parseInt(form.duration_days, 10) || 0;
  const workerWeight = parseInt(form.worker_weight, 10) || 1;

  useEffect(() => {
    if (!products && !messages && !price && !duration) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const handle = setTimeout(() => {
      fetchPlanCostPreview({
        priceBdt: price, durationDays: duration, baseMessages: messages,
        maxProducts: products, workerWeight,
      })
        .then((data) => { if (!cancelled) setPreview(data); })
        .catch(() => { if (!cancelled) setPreview(null); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 350); // debounce — avoid firing on every keystroke across 5 fields
    return () => { cancelled = true; clearTimeout(handle); };
  }, [products, messages, price, duration, workerWeight]);

  const totalCost = preview?.total_bdt ?? 0;
  const profit = preview?.profit_bdt ?? 0;
  const marginPct = preview?.margin_pct ?? 0;

  const marginColor =
    preview?.verdict === "healthy" ? "text-green-600 dark:text-green-400" :
    preview?.verdict === "thin" ? "text-yellow-600 dark:text-yellow-400" :
                                   "text-red-600 dark:text-red-400";
  const marginIcon = preview?.verdict === "healthy" ? "✅" : preview?.verdict === "thin" ? "⚠️" : "❌";

  const tgt = Math.min(parseFloat(targetMargin) || 0, 99);
  const autoPrice = tgt > 0 && totalCost > 0
    ? Math.ceil(totalCost / (1 - tgt / 100))
    : null;

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50 p-4 space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Profit Calculator
      </p>

      {!loading && preview && !preview.configured && (
        <p className="text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-3 py-2">
          ⚠️ {preview.message || "Server not configured yet — set up Server Settings first for real numbers."}
        </p>
      )}

      {preview?.configured && (
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-600 dark:text-gray-400">
            <span>{fmtNumber(products)} products (worst-case enrichment + storage)</span>
            <span>৳{((preview.product_bdt ?? 0) + (preview.storage_bdt ?? 0)).toFixed(4)}</span>
          </div>
          <div className="flex justify-between text-gray-600 dark:text-gray-400">
            <span>{fmtNumber(messages)} messages (worst-case)</span>
            <span>৳{(preview.message_bdt ?? 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-gray-600 dark:text-gray-400">
            <span>Worker share (weight {workerWeight}, {duration} days)</span>
            <span>৳{(preview.worker_bdt ?? 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-medium text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-600 pt-1.5 mt-1">
            <span>Total worst-case cost</span>
            <span>৳{totalCost.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-gray-700 dark:text-gray-300">
            <span>Your price</span>
            <span>৳{fmtNumber(price)}</span>
          </div>
          <div className="flex justify-between font-semibold text-gray-800 dark:text-white/90">
            <span>Net profit (worst case)</span>
            <span className={profit >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
              {profit >= 0 ? "+" : ""}৳{profit.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Margin (% of price)</span>
            <span className={`font-semibold ${marginColor}`}>
              {marginIcon} {price > 0 ? marginPct.toFixed(1) : "—"}%
            </span>
          </div>
          {preview.message && (
            <p className="text-xs text-gray-500 dark:text-gray-400 pt-1">{preview.message}</p>
          )}
        </div>
      )}

      {/* Auto-price setter */}
      <div className="border-t border-gray-200 dark:border-gray-600 pt-3">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Set price from target margin</p>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="number" min="1" max="99"
              value={targetMargin}
              onChange={(e) => setTargetMargin(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-300 bg-transparent px-3 pr-7 text-sm text-gray-800 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
            />
            <span className="absolute inset-y-0 right-2.5 flex items-center text-xs text-gray-400">%</span>
          </div>
          {autoPrice !== null && (
            <span className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
              → ৳{fmtNumber(autoPrice)}
            </span>
          )}
          <button
            type="button"
            disabled={autoPrice === null || totalCost === 0}
            onClick={() => autoPrice && setFormValues({ price_bdt: String(autoPrice) })}
            className="h-9 px-3 rounded-lg bg-brand-500 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            Set Price
          </button>
        </div>
        {parseFloat(targetMargin) >= 100 && (
          <p className="mt-1.5 text-xs text-red-500 dark:text-red-400">
            100% margin is impossible — enter a value from 1 to 99.
          </p>
        )}
        {totalCost === 0 && parseFloat(targetMargin) < 100 && (
          <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
            Enter products, messages, and duration above to calculate.
          </p>
        )}
      </div>
    </div>
  );
}

// ── "View Details" — full read-only breakdown for one saved plan.
// Everything here is already computed server-side (plan_cost_service via
// _with_capacity) and partly visible as small badges/tooltips in the table;
// this is the same data laid out in full so nothing needs a hover to read.
function DetailRow({ label, value, sub }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
      <div className="text-right">
        <span className="text-sm font-medium text-gray-800 dark:text-white/90">{value}</span>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500">{sub}</p>}
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">
        {title}
      </p>
      <div className="divide-y divide-gray-100 dark:divide-gray-800">{children}</div>
    </div>
  );
}

function PackDetails(pack) {
  const verdictColor =
    pack.cost_verdict === "healthy" ? "text-emerald-600 dark:text-emerald-400" :
    pack.cost_verdict === "thin" ? "text-amber-600 dark:text-amber-400" :
    pack.cost_verdict === "losing" ? "text-red-600 dark:text-red-400" :
                                      "text-gray-500 dark:text-gray-400";
  const verdictLabel = {
    healthy: "✅ Healthy margin", thin: "⚠️ Thin margin",
    losing: "🔴 Losing money", unconfigured: "⚠️ Server not configured",
  }[pack.cost_verdict] || "—";

  return (
    <>
      {pack.description && (
        <p className="text-sm text-gray-600 dark:text-gray-300">{pack.description}</p>
      )}

      <Section title="Plan">
        <DetailRow label="Code" value={<code className="font-mono text-xs">{pack.code}</code>} />
        <DetailRow label="Price" value={`৳${fmtNumber(pack.price_bdt)}`} />
        <DetailRow label="Duration" value={`${pack.duration_days} days`} />
        <DetailRow label="Base Messages" value={fmtNumber(pack.base_messages)} />
        <DetailRow label="Max Products" value={fmtNumber(pack.max_products)} />
        <DetailRow
          label="Bonus Messages / Skipped Product"
          value={fmtNumber(pack.msg_per_skipped_product)}
          sub={`Full range: ${messageRange(pack)} messages`}
        />
        <DetailRow label="Worker Weight" value={pack.worker_weight} />
        <DetailRow label="Display Order" value={pack.sort_order} />
        <DetailRow label="Status" value={pack.is_active ? "Active (visible to buyers)" : "Inactive (hidden)"} />
      </Section>

      <Section title="Server Capacity">
        <DetailRow
          label="Product Storage"
          value={pack.capacity_configured
            ? (pack.capacity_activatable_now === null ? "Messages-only — no limit" : `${fmtNumber(pack.capacity_activatable_now)} activatable now`)
            : "No server configured"}
          sub={pack.capacity_blocked ? pack.capacity_message : null}
        />
        <DetailRow
          label="Worker Slots"
          value={pack.worker_room_configured ? `${fmtNumber(pack.worker_slots_used)}/${fmtNumber(pack.worker_page_slots)} used` : "No worker room set"}
          sub={pack.worker_slots_blocked ? pack.worker_slots_message : null}
        />
        <DetailRow
          label="Total Worker Demand (all plans)"
          value={pack.worker_demand_total != null ? `${fmtNumber(pack.worker_demand_projected)}/${fmtNumber(pack.worker_demand_total)}` : "No worker room set"}
          sub={pack.worker_demand_blocked ? pack.worker_demand_message : null}
        />
      </Section>

      <Section title="Worst-Case Cost Breakdown">
        {pack.cost_configured ? (
          <>
            <DetailRow label="Messages" value={`৳${(pack.cost_message_bdt ?? 0).toFixed(2)}`} sub={`${fmtNumber(pack.base_messages)} × worst-case cost/message`} />
            <DetailRow label="Product Enrichment" value={`৳${(pack.cost_product_bdt ?? 0).toFixed(4)}`} sub={`${fmtNumber(pack.max_products)} × worst-case cost/product`} />
            <DetailRow label="Storage" value={`৳${(pack.cost_storage_bdt ?? 0).toFixed(4)}`} sub={`${pack.duration_days} days of disk`} />
            <DetailRow label="Worker Share" value={`৳${(pack.cost_worker_bdt ?? 0).toFixed(2)}`} sub={`weight ${pack.worker_weight} of the server's worker room`} />
            <DetailRow label="Total Worst-Case Cost" value={<span className="font-semibold">৳{(pack.cost_total_bdt ?? 0).toFixed(2)}</span>} />
            <DetailRow label="Price" value={`৳${fmtNumber(pack.price_bdt)}`} />
            <DetailRow
              label="Profit (worst case)"
              value={
                <span className={(pack.cost_profit_bdt ?? 0) >= 0 ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-red-600 dark:text-red-400 font-semibold"}>
                  {(pack.cost_profit_bdt ?? 0) >= 0 ? "+" : ""}৳{(pack.cost_profit_bdt ?? 0).toFixed(2)}
                </span>
              }
              sub={`${pack.cost_margin_pct ?? "—"}% margin`}
            />
            <DetailRow label="Verdict" value={<span className={`font-semibold ${verdictColor}`}>{verdictLabel}</span>} />
            {pack.cost_message && (
              <p className="pt-2 text-xs text-gray-500 dark:text-gray-400">{pack.cost_message}</p>
            )}
          </>
        ) : (
          <p className="text-sm text-amber-600 dark:text-amber-400 py-1.5">
            {pack.cost_message || "Server not configured yet — set SERVER_CORES/SIZE_GB/PRICE_BDT/DURATION_DAYS in .env for a real cost breakdown."}
          </p>
        )}
      </Section>
    </>
  );
}

// Shown once above the plan list — the running "how many workers can I
// still commit to a NEW subscription" number, so the admin sees the
// ceiling before creating/assigning a plan, not only as a 409 afterward.
function WorkerBudgetBanner({ serverConfig }) {
  if (!serverConfig?.worker_room_configured) return null;
  const free = serverConfig.workers_free_to_sell ?? 0;
  const committed = serverConfig.workers_committed ?? 0;
  const total = serverConfig.total_workers ?? 0;
  const danger = free === 0;
  return (
    <div className={`mb-4 flex flex-wrap items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
      danger
        ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
        : "bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-300"
    }`}>
      <span>{danger ? "🔴" : "⚙️"}</span>
      <span>
        Worker budget: <strong>{fmtNumber(committed)}</strong> committed / <strong>{fmtNumber(total)}</strong> total
        — <strong>{fmtNumber(free)}</strong> free to assign to a new subscription.
      </span>
      {danger && <span>No worker capacity left — free up a page or increase SERVER_CORES before assigning another plan.</span>}
    </div>
  );
}

export default function BundlePacks() {
  const { data: serverConfig } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
  });
  // undefined (not 0) until loaded, so the field isn't clamped to 0 pre-fetch
  const totalWorkers = serverConfig?.total_workers || undefined;

  return (
    <>
    <WorkerBudgetBanner serverConfig={serverConfig} />
    <CatalogPage
      title="Subscription Packages"
      minimal
      api={bundlePackApi}
      queryKey="bundle-packs"
      fields={buildFields(totalWorkers)}
      columns={COLUMNS}
      rowLabel={(r) => r.name}
      emptyMessage='No packages yet. Click "Add" to create one.'
      addLabel="Add"
      rowDetails={(row) => <PackDetails {...row} />}
      formFooter={(form, setValues) => (
        <>
          <MessageSuggestionHint form={form} setFormValues={setValues} />
          <PackCalculator form={form} setFormValues={setValues} />
        </>
      )}
    />
    </>
  );
}
