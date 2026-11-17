import { PAGE_SIZE } from "../PageProductsParts";
import { ProductStatusBadge } from "../PageProductsParts";
import { SELLING_FILTERS } from "../PageProductsParts";
import { SELLING_OPTIONS } from "../PageProductsParts";
import { SkeletonRows } from "../PageProductsParts";
import { StockBadge } from "../PageProductsParts";
import KebabMenu from "../../../components/KebabMenu";
import Pagination from "../../../components/Pagination";
import ProductCode from "../../../components/ProductCode";

export default function ProductsTableCard({ d }) {
  const { loading, canDelete, search, setSearch, sellingFilter, setSellingFilter, page, setPage, setSelectedProduct, setDeleteTarget, deleting, openEdit, handleSellingChange, isHeld, filtered, paginated, counts } = d;
  return (
    <>
  {/* Products Table Container */}
  <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
      <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
        <span>📋</span> Product Catalog
        {!loading && (
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
            {filtered.length} {filtered.length === 1 ? "item" : "items"}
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
          placeholder="Search name, code (P101), category..."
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
            paginated.map((product) => (
              <tr key={product.id} className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors ${isHeld(product) ? "bg-amber-50/40 dark:bg-amber-950/10" : ""}`}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 w-9 h-9 rounded-2xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200/50 dark:border-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H2.25c-.621 0-1.125.504-1.125 1.125v1.625c0 .621.504 1.125 1.125 1.125Z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate max-w-xs ${isHeld(product) ? "text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"}`}><ProductCode code={product.code} className="mr-1.5" />{product.product_name}</p>
                      {isHeld(product) && (
                        <span className="mt-0.5 inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                          On hold
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {product.price != null ? `৳${parseFloat(product.price).toFixed(0)}` : "—"}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <StockBadge stock={product.stock} />
                </td>
                <td className="px-6 py-4">
                  <select
                    value={product.sale_status || "continue"}
                    onChange={(e) => handleSellingChange(product, e.target.value)}
                    title="Hold hides the product from customers and the bot until you continue it"
                    className={`text-xs font-bold rounded-xl border px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${
                      isHeld(product)
                        ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-900 dark:text-white"
                    }`}
                  >
                    {SELLING_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-4">
                  <ProductStatusBadge status={product.review_status} />
                </td>
                <td className="px-6 py-4">
                  <KebabMenu items={[
                    { label: "View", onClick: () => setSelectedProduct(product) },
                    { label: "Edit", onClick: () => openEdit(product) },
                    ...(canDelete ? ["divider", { label: "Delete", onClick: () => setDeleteTarget(product), disabled: deleting, danger: true }] : []),
                  ]} />
                </td>
              </tr>
            ))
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
