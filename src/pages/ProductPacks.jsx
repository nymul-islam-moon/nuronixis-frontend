import CatalogPage, { fmtPrice, fmtNumber } from "../components/CatalogPage";
import { productPackApi } from "../api";

const FIELDS = [
  { name: "code",          label: "Code",                 type: "text",     required: true, createOnly: true, hint: "Unique identifier", placeholder: "e.g. products_100" },
  { name: "display_name",  label: "Display Name",         type: "text",     required: true, placeholder: "e.g. 100 Product Slots" },
  { name: "product_slots", label: "Product Slots",        type: "number",   required: true, hint: "How many products the merchant can upload", placeholder: "100" },
  { name: "price",         label: "Price (BDT)",          type: "currency", required: true, hint: "Enter in BDT (e.g. 250). Stored as cents.", placeholder: "250" },
  { name: "description",   label: "Description",          type: "textarea" },
  { name: "is_active",     label: "Active",               type: "toggle",   default: true },
];

const COLUMNS = [
  { label: "Name",   render: (r) => (
      <div>
        <span className="text-sm font-medium text-gray-800 dark:text-white/90">{r.display_name}</span>
        <code className="block text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">{r.code}</code>
      </div>
    ) },
  { label: "Slots",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{fmtNumber(r.product_slots)}</span> },
  { label: "Price",  render: (r) => <span className="text-sm font-medium text-gray-800 dark:text-white/90">{fmtPrice(r.price_cents)}</span> },
  { label: "Per Slot", render: (r) => <span className="text-sm text-gray-500 dark:text-gray-400">{(r.price_cents / r.product_slots / 100).toFixed(2)} BDT</span> },
];

export default function ProductPacks() {
  return (
    <CatalogPage
      title="Product Packs"
      subtitle="One-time top-up SKU. Buy N product upload slots. Insert-only — deletes don't refund. See master plan section 11.2."
      api={productPackApi}
      queryKey="product-packs"
      fields={FIELDS}
      columns={COLUMNS}
      rowLabel={(r) => r.display_name}
      emptyMessage='No packs yet. Click "Add Pack" to create one — see master plan section 11.8 for the reference values.'
      addLabel="Add Pack"
    />
  );
}
