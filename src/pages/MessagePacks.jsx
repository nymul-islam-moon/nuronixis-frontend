import CatalogPage, { fmtPrice, fmtNumber } from "../components/CatalogPage";
import { messagePackApi } from "../api";

const FIELDS = [
  { name: "code",         label: "Code",         type: "text",     required: true, createOnly: true, hint: "Unique identifier", placeholder: "e.g. messages_20k" },
  { name: "display_name", label: "Display Name", type: "text",     required: true, placeholder: "e.g. 20,000 Messages" },
  { name: "messages",     label: "Message Count", type: "number",  required: true, hint: "How many messenger messages this pack gives", placeholder: "20000" },
  { name: "price",        label: "Price (BDT)",   type: "currency", required: true, hint: "Enter in BDT (e.g. 2900). Stored as cents.", placeholder: "2900" },
  { name: "description",  label: "Description",   type: "textarea" },
  { name: "is_active",    label: "Active",        type: "toggle",   default: true },
];

const COLUMNS = [
  { label: "Name",     render: (r) => (
      <div>
        <span className="text-sm font-medium text-gray-800 dark:text-white/90">{r.display_name}</span>
        <code className="block text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">{r.code}</code>
      </div>
    ) },
  { label: "Messages", render: (r) => <span className="text-sm text-gray-700 dark:text-gray-300">{fmtNumber(r.messages)}</span> },
  { label: "Price",    render: (r) => <span className="text-sm font-medium text-gray-800 dark:text-white/90">{fmtPrice(r.price_cents)}</span> },
  { label: "Per Msg",  render: (r) => <span className="text-sm text-gray-500 dark:text-gray-400">{(r.price_cents / r.messages / 100).toFixed(3)} BDT</span> },
];

export default function MessagePacks() {
  return (
    <CatalogPage
      title="Message Packs"
      subtitle="One-time top-up SKU. Stackable, never self-expire. Bot cuts off hard at balance = 0. See master plan section 11.3."
      api={messagePackApi}
      queryKey="message-packs"
      fields={FIELDS}
      columns={COLUMNS}
      rowLabel={(r) => r.display_name}
      emptyMessage='No packs yet. Click "Add Pack" to create one — see master plan section 11.8 for the reference values.'
      addLabel="Add Pack"
    />
  );
}
