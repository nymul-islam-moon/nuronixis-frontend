import CatalogPage, { fmtNumber } from "../../components/CatalogPage";
import { bundlePackApi } from "../../api";
import { useState } from "react";

// Cost constants (BDT) — derived from OpenAI pricing at 120 BDT/USD.
// COST_PER_PRODUCT: worst-case at max field lengths (name 200ch + category 100ch + desc 2500ch).
//   LLM input ~1100 tokens ($0.000165) + output ~700 tokens ($0.000420) + 3 embeddings ~1480 tokens ($0.000030) = ~$0.000615 → ৳0.074; rounded up to ৳0.08.
// COST_PER_MESSAGE: gpt-4o-mini intent classify (~$0.000075) + occasional business-info reply (~$0.000030) = ~$0.000105 → ৳0.013; rounded up to ৳0.015.
const COST_PER_PRODUCT = 0.08;   // max-char worst case: LLM normalise + 3 embeddings per product
const COST_PER_MESSAGE = 0.015;  // intent classify + embed query + gpt-4o-mini capped reply

const FIELDS = [
  { name: "name",          label: "Display Name",               type: "text",     required: true, placeholder: "Starter" },
  { name: "price_bdt",     label: "Price (BDT)",                type: "number",   required: true, hint: "Whole BDT, no cents. Example: 6000 for ৳6,000.", placeholder: "6000" },
  { name: "duration_days", label: "Duration (days)",            type: "number",   required: true, hint: "Server access days granted by this package.", placeholder: "30" },
  { name: "base_messages", label: "Base Messages",              type: "number",   required: true, hint: "Messages granted when all product slots are taken.", placeholder: "10000" },
  { name: "max_products",  label: "Max Products (slider max)",  type: "number",   required: true, hint: "Upper bound of the product slider on the purchase page.", placeholder: "100" },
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
];

/* ── Real-time profit calculator ── */
function PackCalculator({ form, setFormValues }) {
  const [targetMargin, setTargetMargin] = useState("70");
  const [serverCost,   setServerCost]   = useState("");

  const products = parseInt(form.max_products,  10) || 0;
  const messages = parseInt(form.base_messages, 10) || 0;
  const price    = parseInt(form.price_bdt,     10) || 0;
  const srvCost  = parseFloat(serverCost) || 0;

  const productCost = products * COST_PER_PRODUCT;
  const messageCost = messages * COST_PER_MESSAGE;
  const apiCost     = productCost + messageCost;
  const totalCost   = apiCost + srvCost;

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

      {/* Server overhead input */}
      <div>
        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
          Server overhead per subscription (BDT)
          <span className="ml-1 text-gray-400 dark:text-gray-500">— monthly server cost ÷ active subscriptions</span>
        </label>
        <input
          type="number" min="0" placeholder="e.g. 200"
          value={serverCost}
          onChange={(e) => setServerCost(e.target.value)}
          className="h-8 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
        />
      </div>

      {/* Cost breakdown */}
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-gray-600 dark:text-gray-400">
          <span>{fmtNumber(products)} products × ৳{COST_PER_PRODUCT}</span>
          <span>৳{productCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-600 dark:text-gray-400">
          <span>{fmtNumber(messages)} messages × ৳{COST_PER_MESSAGE}</span>
          <span>৳{messageCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>API cost subtotal</span>
          <span>৳{apiCost.toFixed(2)}</span>
        </div>
        {srvCost > 0 && (
          <div className="flex justify-between text-gray-600 dark:text-gray-400">
            <span>Server overhead</span>
            <span>৳{srvCost.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between font-medium text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-600 pt-1.5 mt-1">
          <span>Total cost</span>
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
      subtitle="Unified subscription package. Each row is one purchasable package. Merchants pick product slots with the slider; unused slots convert to bonus messages at an auto-calculated rate. Trial ৳800 / Starter ৳6,000 / Growth ৳11,000 / Pro ৳20,000 are seeded on fresh install."
      api={bundlePackApi}
      queryKey="bundle-packs"
      fields={FIELDS}
      columns={COLUMNS}
      rowLabel={(r) => r.name}
      emptyMessage='No packages yet. Click "Add Package" to create one — see plan Appendix F.10 for the locked values.'
      addLabel="Add Package"
      formFooter={(form, setValues) => (
        <PackCalculator form={form} setFormValues={setValues} />
      )}
    />
  );
}
