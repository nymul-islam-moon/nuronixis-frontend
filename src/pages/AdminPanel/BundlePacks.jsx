import CatalogPage, { fmtNumber } from "../../components/CatalogPage";
import { bundlePackApi, fetchServerConfig } from "../../api";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

// Phase 2 (subscription cost fix): per-unit costs are no longer hardcoded
// guesses. They come live from /api/admin/server-config — cost_per_product_bdt
// is storage (server_capacity_service.py) + LLM enrichment cost
// (product_cost_service.py) combined; cost_per_message_bdt is the real
// worst-case LLM cost for the bounded message pipeline (message_cost_
// service.py). All three are real, bounded numbers, not guesses.

const FIELDS = [
  { name: "name",          label: "Display Name",               type: "text",     required: true, placeholder: "Starter" },
  { name: "price_bdt",     label: "Price (BDT)",                type: "number",   required: true, hint: "Whole BDT, no cents. Example: 6000 for ৳6,000.", placeholder: "6000" },
  { name: "duration_days", label: "Duration (days)",            type: "number",   required: true, hint: "Server access days granted by this package.", placeholder: "30" },
  { name: "base_messages", label: "Base Messages",              type: "number",   required: true, hint: "Messages granted when all product slots are taken.", placeholder: "10000" },
  { name: "max_products",  label: "Max Products (slider max)",  type: "number",   required: true, hint: "Upper bound of the product slider on the purchase page.", placeholder: "100" },
  { name: "worker_weight", label: "Worker Weight",              type: "number",   required: true, hint: "Workers a page on this plan gets when busy (fair-share, not a fixed reservation). Higher = more pages fit fewer at once; lower = fewer pages max but each gets less priority under contention.", placeholder: "1", default: 1 },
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
  { label: "Server Capacity", render: (r) => <CapacityBadge pack={r} /> },
  { label: "Worker Slots", render: (r) => <WorkerSlotBadge pack={r} /> },
];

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

/* ── Real-time profit calculator ── */
function PackCalculator({ form, setFormValues }) {
  const [targetMargin, setTargetMargin] = useState("70");

  const { data: serverConfig, isLoading: loadingServerConfig } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
    staleTime: 60_000,
  });

  const costPerProduct = serverConfig?.cost_per_product_bdt ?? 0;
  const costPerMessage = serverConfig?.cost_per_message_bdt ?? 0;
  const serverConfigured = !!serverConfig?.configured;

  const products = parseInt(form.max_products,  10) || 0;
  const messages = parseInt(form.base_messages, 10) || 0;
  const price    = parseInt(form.price_bdt,     10) || 0;

  const productCost = products * costPerProduct;
  const messageCost = messages * costPerMessage;
  const totalCost   = productCost + messageCost;

  const profit    = price - totalCost;
  const marginPct = price > 0 ? (profit / price) * 100 : 0;
  const markupPct = totalCost > 0 ? (profit / totalCost) * 100 : 0;

  const marginColor =
    marginPct >= 80 ? "text-green-600 dark:text-green-400" :
    marginPct >= 60 ? "text-yellow-600 dark:text-yellow-400" :
                      "text-red-600 dark:text-red-400";
  const marginIcon = marginPct >= 80 ? "✅" : marginPct >= 60 ? "⚠️" : "❌";

  const tgt = Math.min(parseFloat(targetMargin) || 0, 99);
  const autoPrice = tgt > 0 && totalCost > 0
    ? Math.ceil(totalCost / (1 - tgt / 100))
    : null;

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50 p-4 space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Profit Calculator
      </p>

      {!loadingServerConfig && !serverConfigured && (
        <p className="text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-3 py-2">
          ⚠️ No server configured yet — costs below default to ৳0. Set up Server Settings first for real numbers.
        </p>
      )}

      {/* Cost breakdown — real numbers, sourced from Server Settings (products)
          and the bounded message pipeline (messages), not hardcoded guesses. */}
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-gray-600 dark:text-gray-400">
          <span>{fmtNumber(products)} products × ৳{costPerProduct.toFixed(4)}</span>
          <span>৳{productCost.toFixed(2)}</span>
        </div>
        {serverConfigured && (serverConfig?.cost_per_product_storage_bdt > 0 || serverConfig?.cost_per_product_llm_bdt > 0) && (
          <div className="pl-3 text-[11px] text-gray-400 dark:text-gray-500 space-y-0.5">
            <div className="flex justify-between">
              <span>— storage</span>
              <span>৳{(serverConfig.cost_per_product_storage_bdt ?? 0).toFixed(6)}/product</span>
            </div>
            <div className="flex justify-between">
              <span>— LLM enrichment</span>
              <span>৳{(serverConfig.cost_per_product_llm_bdt ?? 0).toFixed(4)}/product</span>
            </div>
          </div>
        )}
        <div className="flex justify-between text-gray-600 dark:text-gray-400">
          <span>{fmtNumber(messages)} messages × ৳{costPerMessage.toFixed(4)}</span>
          <span>৳{messageCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-medium text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-600 pt-1.5 mt-1">
          <span>Total cost (LLM + storage)</span>
          <span>৳{totalCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-700 dark:text-gray-300">
          <span>Your price</span>
          <span>৳{fmtNumber(price)}</span>
        </div>
        <div className="flex justify-between font-semibold text-gray-800 dark:text-white/90">
          <span>Net profit</span>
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
        {totalCost > 0 && price > 0 && (
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Markup (% over cost)</span>
            <span className="font-medium">{markupPct.toFixed(0)}%</span>
          </div>
        )}
      </div>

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
            Enter products and messages above to calculate.
          </p>
        )}
      </div>
    </div>
  );
}

export default function BundlePacks() {
  return (
    <CatalogPage
      title="Subscription Packages"
      minimal
      api={bundlePackApi}
      queryKey="bundle-packs"
      fields={FIELDS}
      columns={COLUMNS}
      rowLabel={(r) => r.name}
      emptyMessage='No packages yet. Click "Add" to create one.'
      addLabel="Add"
      formFooter={(form, setValues) => (
        <PackCalculator form={form} setFormValues={setValues} />
      )}
    />
  );
}
