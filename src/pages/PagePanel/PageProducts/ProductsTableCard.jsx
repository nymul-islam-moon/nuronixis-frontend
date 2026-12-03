import { SELLING_FILTERS } from "../PageProductsParts";
import DataTable from "../../../components/DataTable";
import ProductGroupRows from "./ProductGroupRows";

const COLUMNS = [
  { key: "product", header: "Product", sort: "name", firstOrder: "asc" },
  { key: "price", header: "Price", sort: "price", firstOrder: "asc" },
  { key: "stock", header: "Stock", sort: "stock", firstOrder: "asc" },
  { key: "selling", header: "Selling" },
  { key: "status", header: "Status" },
  { key: "actions", header: "Actions" },
];

// Products come one page at a time from the server (search, selling filter, sort and paging included).
export default function ProductsTableCard({ d }) {
  const { table, sellingFilter, setSellingFilter, counts } = d;
  return (
    <DataTable
      table={table}
      columns={COLUMNS}
      title="Product Catalog"
      searchPlaceholder="Search name, code (P101), option (5kg)…"
      rowKey={(g) => g.key}
      empty={{ title: sellingFilter === "hold" ? "No products on hold" : "No products found", body: 'Click "Upload Product" to get started.' }}
      renderRow={(g) => <ProductGroupRows g={{ ...g, hasOptions: g.rows.length > 1 }} d={d} />}
      toolbar={
        <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-1">
          {SELLING_FILTERS.map((f) => (
            <button
              key={f.key} type="button" onClick={() => setSellingFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                sellingFilter === f.key
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
            >
              {f.label} <span className="ml-0.5 opacity-60">{counts[f.key === "all" ? "total" : f.key] ?? 0}</span>
            </button>
          ))}
        </div>
      }
    />
  );
}
