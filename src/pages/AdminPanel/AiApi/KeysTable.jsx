import DataTable from "../../../components/DataTable";
import KeyRow from "./KeyRow";

// One page of keys at a time; search and sort run on the server.
export default function KeysTable({ d }) {
  const columns = [
    { key: "use", header: "Use", sort: "is_active", firstOrder: "desc" },
    { key: "key", header: "Key", sort: "label", firstOrder: "asc" },
    { key: "status", header: "Status", sort: "status", firstOrder: "asc" },
    { key: "actions", header: "Actions", headClassName: "text-right" },
  ];
  return (
    <DataTable
      table={d.keysT} columns={columns} title="AI API keys" searchPlaceholder="Search keys…" rowKey={(r) => r.id}
      renderRow={(row) => <KeyRow row={row} d={d} />}
      empty={{ title: "No AI API key yet", body: "Add the OpenAI key, press Check, then turn it on. Until then the bot cannot use AI." }}
    />
  );
}
