import { PAGE_SIZE } from "../PageProductsParts";
import { SELLING_FILTERS } from "../PageProductsParts";
import { SkeletonRows } from "../PageProductsParts";
import Pagination from "../../../components/Pagination";
import ProductGroupRows from "./ProductGroupRows";

export default function ProductsTableCard({ d }) {
  const { loading, search, setSearch, sellingFilter, setSellingFilter, page, setPage, filtered, paginated, counts } = d;
  return (
    <>
  {/* Products Table Container */}
  <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
      <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
        <span>📋</span> Product Catalog
        {!loading && (
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </span>
        )}
      </h3>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-1">
        {SELLING_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => { setSellingFilter(f.key); setPage(1); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              sellingFilter === f.key
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
          >
            {f.label} <span className="ml-0.5 opacity-60">{f.key === "all" ? counts.total : counts[f.key]}</span>
          </button>
        ))}
      </div>
      <div className="relative w-full sm:w-72">
        <span className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-slate-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
        </span>
        <input autoComplete="off"
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search name, code (P101), option (5kg)…"
          autoComplete="off"
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all placeholder:text-slate-400"
        />
      </div>
      </div>
    </div>

    <div className="overflow-x-auto rounded-b-3xl">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800">
            {["Product", "Price", "Stock", "Selling", "Status", "Actions"].map((h) => (
              <th key={h} className="px-6 py-3">
                <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {loading ? (
            <SkeletonRows cols={6} rows={5} />
          ) : filtered.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                {search
                  ? `No products match "${search}".`
                  : sellingFilter === "hold"
                  ? "No products on hold."
                  : 'No products found. Click "Upload Product" to get started.'}
              </td>
            </tr>
          ) : (
            paginated.map((g) => <ProductGroupRows key={g.key} g={g} d={d} />)
          )}
        </tbody>
      </table>
    </div>
    <Pagination
      currentPage={page}
      totalItems={filtered.length}
      pageSize={PAGE_SIZE}
      onPageChange={setPage}
    />
  </div>
    </>
  );
}
