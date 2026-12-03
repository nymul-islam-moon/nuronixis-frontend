import DataTable from "../../../components/DataTable";
import KeyRow from "./KeyRow";

const COLUMNS = [
  { key: "use", header: "Use", sort: "is_active", firstOrder: "desc" },
  { key: "key", header: "Key", sort: "label", firstOrder: "asc" },
  { key: "status", header: "Status", sort: "status", firstOrder: "asc" },
  { key: "actions", header: "Actions" },
];

// The OpenAI keys, one page at a time. KeyRow draws the whole row (switch, name, status, ⋮ menu).
export default function KeysTable({ d }) {
  return (
    <DataTable
      table={d.keysTable} columns={COLUMNS} searchPlaceholder="Search keys…"
      renderRow={(row) => <KeyRow row={row} d={d} />}
      empty={{ title: "No AI API key yet", body: "Add the OpenAI key, press Check, then turn it on. Until then the bot cannot use AI." }}
    />
  );
}
