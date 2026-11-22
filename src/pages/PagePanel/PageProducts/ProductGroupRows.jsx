import { ProductStatusBadge, SELLING_OPTIONS, StockBadge } from "../PageProductsParts";
import KebabMenu from "../../../components/KebabMenu";
import ProductCode from "../../../components/ProductCode";
import { valueLabel } from "../../../utils/productGroups";

// One product in the Products table. A product with options is one row (price range, total stock, one Selling
// switch for all options) with its options folded under it; a plain product is one row as before.

const effective = (p) => Number(p.discount_price ?? p.price ?? 0);
const tk = (n) => `৳${Math.round(n).toLocaleString("en-US")}`;
const selectCls = (held) => `text-xs font-bold rounded-xl border px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${
  held
    ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-900 dark:text-white"
}`;

function BoxIcon() {
  return (
    <div className="shrink-0 w-9 h-9 rounded-2xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200/50 dark:border-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H2.25c-.621 0-1.125.504-1.125 1.125v1.625c0 .621.504 1.125 1.125 1.125Z" />
      </svg>
    </div>
  );
}

function HeldTag() {
  return (
    <span className="mt-0.5 inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300">
      On hold
    </span>
  );
}

// Stock out: a red tag on the product and a red edge on its row, so it is found at a glance.
function OutTag({ text = "Stock out" }) {
  return (
    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300" data-testid="stock-out-tag">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />{text}
    </span>
  );
}
const OUT_EDGE = "shadow-[inset_3px_0_0_0_rgb(244_63_94)]";

function Price({ row }) {
  return <span className="text-xs font-extrabold text-slate-900 dark:text-white">{row.price != null ? tk(effective(row)) : "—"}</span>;
}

function SellingSelect({ row, d }) {
  return (
    <select value={row.sale_status || "continue"} onChange={(e) => d.handleSellingChange(row, e.target.value)}
      title="Hold hides it from customers and the bot until you continue it" className={selectCls(d.isHeld(row))}>
      {SELLING_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  );
}

function rowMenu(row, d) {
  return [
    { label: "View", onClick: () => d.setSelectedProduct(row) },
    { label: "Edit", onClick: () => d.openEdit(row) },
    ...(d.canDelete ? ["divider", { label: "Delete", onClick: () => d.setDeleteTarget(row), disabled: d.deleting, danger: true }] : []),
  ];
}

// A product without options: one row, exactly as before.
function PlainRow({ g, d }) {
  const p = g.rows[0];
  const held = d.isHeld(p);
  const out = d.isOut(p);
  return (
    <tr className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors ${held ? "bg-amber-50/40 dark:bg-amber-950/10" : out ? "bg-rose-50/40 dark:bg-rose-950/10" : ""}`} data-testid="product-row">
      <td className={`px-6 py-4 ${out ? OUT_EDGE : ""}`}>
        <div className="flex items-center gap-3">
          <span className="-ml-2 w-6 shrink-0" aria-hidden="true" />{/* lines up with the arrow of products with options */}
          <BoxIcon />
          <div className="min-w-0">
            <p className={`text-xs font-bold truncate max-w-xs ${held ? "text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"}`}><ProductCode code={p.code} className="mr-1.5" />{p.product_name}</p>
            <div className="flex flex-wrap gap-1">{held && <HeldTag />}{out && <OutTag />}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4"><Price row={p} /></td>
      <td className="px-6 py-4"><StockBadge stock={p.stock} /></td>
      <td className="px-6 py-4"><SellingSelect row={p} d={d} /></td>
      <td className="px-6 py-4"><ProductStatusBadge status={p.review_status} /></td>
      <td className="px-6 py-4"><KebabMenu items={rowMenu(p, d)} /></td>
    </tr>
  );
}

function StatusMix({ rows }) {
  const counts = rows.reduce((m, r) => ({ ...m, [r.review_status]: (m[r.review_status] || 0) + 1 }), {});
  const keys = Object.keys(counts);
  if (keys.length === 1) return <ProductStatusBadge status={keys[0]} />;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {keys.map((k) => (
        <span key={k} className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {counts[k]}× <ProductStatusBadge status={k} />
        </span>
      ))}
    </div>
  );
}

// A product with options: the product row, then its options when open.
function GroupRows({ g, d }) {
  const open = d.isOpen(g);
  const prices = g.rows.filter((r) => r.price != null).map(effective);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const stock = g.rows.reduce((s, r) => s + (r.stock || 0), 0);
  const outCount = g.rows.filter(d.isOut).length;
  const heldCount = g.rows.filter(d.isHeld).length;
  const selling = heldCount === 0 ? "continue" : heldCount === g.rows.length ? "hold" : "mixed";
  const allHeld = selling === "hold";
  return (
    <>
      <tr className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors ${allHeld ? "bg-amber-50/40 dark:bg-amber-950/10" : outCount ? "bg-rose-50/40 dark:bg-rose-950/10" : ""}`} data-testid="product-group-row">
        <td className={`px-6 py-4 ${outCount ? OUT_EDGE : ""}`}>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => d.toggleExpanded(g.key)} aria-expanded={open}
              aria-label={`${open ? "Hide" : "Show"} options of ${g.name}`} data-testid="product-group-toggle"
              className="-ml-2 shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
              <svg className={`w-4 h-4 transition-transform ${open ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </button>
            <BoxIcon />
            <div className="min-w-0">
              <p className={`text-xs font-bold truncate max-w-xs ${allHeld ? "text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"}`}><ProductCode code={g.code} className="mr-1.5" />{g.name}</p>
              <button type="button" onClick={() => d.toggleExpanded(g.key)} data-testid="product-option-count"
                className="mt-0.5 inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700">
                {g.rows.length} {g.rows.length === 1 ? "option" : "options"}
              </button>
              {allHeld && <span className="ml-1.5"><HeldTag /></span>}
              {outCount > 0 && <span className="ml-1.5"><OutTag text={outCount === g.rows.length ? "Stock out" : `${outCount} of ${g.rows.length} stock out`} /></span>}
            </div>
          </div>
        </td>
        <td className="px-6 py-4">
          <span className="text-xs font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
            {prices.length ? (lo === hi ? tk(lo) : `${tk(lo)} – ${tk(hi)}`) : "—"}
          </span>
        </td>
        <td className="px-6 py-4">
          <StockBadge stock={stock} />
        </td>
        <td className="px-6 py-4">
          <select value={selling} onChange={(e) => d.handleGroupSelling(g, e.target.value)} data-testid="product-group-selling"
            title="Applies to every option of this product" className={selectCls(selling !== "continue")}>
            {selling === "mixed" && <option value="mixed" disabled>Mixed</option>}
            {SELLING_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label} all</option>)}
          </select>
        </td>
        <td className="px-6 py-4"><StatusMix rows={g.rows} /></td>
        <td className="px-6 py-4">
          <KebabMenu items={[
            { label: open ? "Hide options" : "Show options", onClick: () => d.toggleExpanded(g.key) },
            ...(d.canDelete ? ["divider", { label: "Delete product", onClick: () => d.deleteGroup(g), disabled: d.deleting, danger: true }] : []),
          ]} />
        </td>
      </tr>
      {open && d.visibleRows(g).map((r) => {
        const held = d.isHeld(r);
        const out = d.isOut(r);
        return (
          <tr key={r.id} className={`bg-slate-50/70 dark:bg-slate-800/20 ${held ? "bg-amber-50/40 dark:bg-amber-950/10" : out ? "bg-rose-50/40 dark:bg-rose-950/10" : ""}`} data-testid="product-option-row">
            <td className={`py-3 pr-6 pl-[4.75rem] ${out ? OUT_EDGE : ""}`}>
              <div className="flex items-center gap-2 border-l-2 border-slate-200 dark:border-slate-700 pl-3">
                <div className="min-w-0">
                  <p className={`text-xs font-bold ${held ? "text-slate-500 dark:text-slate-400" : "text-slate-800 dark:text-slate-100"}`}><ProductCode code={r.option_code} className="mr-1.5" />{valueLabel(r) || r.product_name}</p>
                  <p className="text-[10px] text-slate-400 truncate max-w-[14rem]">{r.product_name}</p>
                  <div className="flex flex-wrap gap-1">{held && <HeldTag />}{out && <OutTag />}</div>
                </div>
              </div>
            </td>
            <td className="px-6 py-3"><Price row={r} /></td>
            <td className="px-6 py-3"><StockBadge stock={r.stock} /></td>
            <td className="px-6 py-3"><SellingSelect row={r} d={d} /></td>
            <td className="px-6 py-3"><ProductStatusBadge status={r.review_status} /></td>
            <td className="px-6 py-3"><KebabMenu items={rowMenu(r, d)} /></td>
          </tr>
        );
      })}
      {open && d.visibleRows(g).length < g.rows.length && (
        <tr className="bg-slate-50/70 dark:bg-slate-800/20" data-testid="product-options-more">
          <td colSpan={6} className="py-2 pr-6 pl-[4.75rem] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Showing {d.visibleRows(g).length} of {g.rows.length} options ·{" "}
            <button type="button" onClick={() => d.showAllOptions(g.key)} className="font-bold text-brand-600 hover:underline dark:text-brand-400" data-testid="product-options-show-all">
              Show all options
            </button>
          </td>
        </tr>
      )}
    </>
  );
}

export default function ProductGroupRows({ g, d }) {
  return g.hasOptions ? <GroupRows g={g} d={d} /> : <PlainRow g={g} d={d} />;
}
