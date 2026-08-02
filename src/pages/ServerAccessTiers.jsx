import CatalogPage, { fmtPrice, fmtNumber } from "../components/CatalogPage";
import { serverTierApi } from "../api";

const FIELDS = [
  { name: "code",          label: "Code",                type: "text",     required: true, createOnly: true, hint: "Unique identifier — cannot change after create", placeholder: "e.g. basic" },
  { name: "display_name",  label: "Display Name",        type: "text",     required: true, placeholder: "e.g. Basic" },
  { name: "catalog_max",   label: "Catalog Max",         type: "number",   required: true, hint: "Max products this tier's account can hold", placeholder: "200" },
  { name: "price",         label: "Monthly Price (BDT)", type: "currency", required: true, hint: "Enter in BDT (e.g. 650). Stored as cents.", placeholder: "650" },
  { name: "duration_days", label: "Billing Cycle (days)", type: "number",  required: true, default: 30, placeholder: "30" },
  { name: "description",   label: "Description",         type: "textarea", placeholder: "What merchants get for this tier." },
  { name: "is_active",     label: "Active",              type: "toggle",   default: true },
];

const COLUMNS = [
  { label: "Name",         render: (r) => (
      <div>
        <span className="text-sm font-medium text-gray-800 dark:text-white/90">{r.display_name}</span>
        <code className="block text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">{r.code}</code>
      </div>
    ) },
  { label: "Catalog Max",  render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{fmtNumber(r.catalog_max)}</span> },
  { label: "Monthly Price", render: (r) => <span className="text-sm font-medium text-gray-800 dark:text-white/90">{fmtPrice(r.price_cents)}</span> },
  { label: "Cycle",        render: (r) => <span className="text-sm text-gray-500 dark:text-gray-400">{r.duration_days} days</span> },
];

export default function ServerAccessTiers() {
  return (
    <CatalogPage
      title="Server Access Tiers"
      subtitle="Recurring monthly SKU that keeps a merchant's account alive and sets their catalog ceiling. See master plan section 11.1."
      api={serverTierApi}
      queryKey="server-access-tiers"
      fields={FIELDS}
      columns={COLUMNS}
      rowLabel={(r) => r.display_name}
      emptyMessage='No tiers yet. Click "Add Tier" to create one — see master plan section 11.8 for the reference values.'
      addLabel="Add Tier"
    />
  );
}
