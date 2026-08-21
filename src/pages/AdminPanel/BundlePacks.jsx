import CatalogPage, { fmtNumber } from "../../components/CatalogPage";
import { bundlePackApi } from "../../api";

// S6.M6 — BundlePack admin CRUD. Unified subscription SKU (Appendix F).
// Prices are stored in whole BDT (no cents) so we use `number`, not `currency`.

const FIELDS = [
  { name: "code",                    label: "Code (unique)",              type: "text",     required: true, hint: "Short slug like trial / starter / growth / pro. Immutable after creation.", placeholder: "starter" },
  { name: "name",                    label: "Display Name",               type: "text",     required: true, placeholder: "Starter" },
  { name: "price_bdt",               label: "Price (BDT)",                type: "number",   required: true, hint: "Whole BDT, no cents. Example: 6000 for ৳6,000.", placeholder: "6000" },
  { name: "duration_days",           label: "Duration (days)",            type: "number",   required: true, hint: "Server access days granted by this package.", placeholder: "30" },
  { name: "base_messages",           label: "Base Messages",              type: "number",   required: true, hint: "Messages granted when the slider is at max products.", placeholder: "10000" },
  { name: "max_products",            label: "Max Products (slider max)",  type: "number",   required: true, hint: "Upper bound of the product slider on the purchase page.", placeholder: "100" },
  { name: "msg_per_skipped_product", label: "Bonus Messages / Skipped Slot", type: "number", required: true, hint: "Extra messages per unused product slot. Set to 0 for Trial-like packages.", placeholder: "25" },
  { name: "sort_order",              label: "Display Order",              type: "number",   hint: "Lower shows first on the purchase page.", placeholder: "1" },
  { name: "is_trial",                label: "Trial Package",              type: "toggle",   default: false },
  { name: "is_active",               label: "Active (visible to buyers)", type: "toggle",   default: true },
  { name: "description",             label: "Description",                type: "textarea" },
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
        {r.is_trial && (
          <span className="inline-block mt-1 rounded bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-200">
            TRIAL
          </span>
        )}
      </div>
    ) },
  { label: "Price",     render: (r) => <span className="text-sm font-medium text-gray-800 dark:text-white/90">৳{fmtNumber(r.price_bdt)}</span> },
  { label: "Duration",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{r.duration_days} days</span> },
  { label: "Products",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">up to {fmtNumber(r.max_products)}</span> },
  { label: "Messages",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{messageRange(r)}</span> },
  { label: "Cost/msg",  render: (r) => <span className="text-sm text-gray-500 dark:text-gray-400">{costPerMsgRange(r)}</span> },
];

export default function BundlePacks() {
  return (
    <CatalogPage
      title="Subscription Packages"
      subtitle="Unified BundlePack SKU (Appendix F). Each row is one purchasable package. Merchants pick products with the slider on the purchase page; unused product slots convert to bonus messages at the ratio below. Trial ৳800 / Starter ৳6,000 / Growth ৳11,000 / Pro ৳20,000 are seeded on fresh install."
      api={bundlePackApi}
      queryKey="bundle-packs"
      fields={FIELDS}
      columns={COLUMNS}
      rowLabel={(r) => r.name}
      emptyMessage='No packages yet. Click "Add Package" to create one — see plan Appendix F.10 for the locked values.'
      addLabel="Add Package"
    />
  );
}
