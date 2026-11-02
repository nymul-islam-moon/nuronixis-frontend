import { newVariant, MAX_VARIANTS } from "../utils/variants";

const field = "w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30";

// Attribute rows ("Size: 1kg") for one variant. Used for every variant of a new product and for
// the single variant being edited.
export function AttributePairs({ attributes, pairs, onChange, disabled }) {
  const setPair = (i, patch) => onChange(pairs.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const used = pairs.map((p) => p.key);
  return (
    <div className="space-y-2">
      {pairs.map((p, i) => (
        <div key={i} className="flex gap-2">
          <select
            className={`${field} sm:w-44`}
            value={p.key}
            disabled={disabled}
            onChange={(e) => setPair(i, { key: e.target.value })}
            aria-label="Attribute"
          >
            <option value="">Attribute…</option>
            {attributes.map((a) => (
              <option key={a.key} value={a.key} disabled={used.includes(a.key) && p.key !== a.key}>{a.name}</option>
            ))}
          </select>
          <input
            className={field}
            maxLength={40}
            placeholder="Value, e.g. 1kg"
            value={p.value}
            disabled={disabled}
            onChange={(e) => setPair(i, { value: e.target.value })}
            autoComplete="off"
          />
          {pairs.length > 1 && (
            <button type="button" disabled={disabled} onClick={() => onChange(pairs.filter((_, j) => j !== i))}
              className="px-2 text-gray-400 hover:text-rose-500" aria-label="Remove attribute">✕</button>
          )}
        </div>
      ))}
      {pairs.length < attributes.length && (
        <button type="button" disabled={disabled} onClick={() => onChange([...pairs, { key: "", value: "" }])}
          className="text-xs font-semibold text-blue-600 dark:text-blue-400">+ Add another attribute</button>
      )}
    </div>
  );
}

// The Variants list of the upload form: one card per variant with its attributes, price, discount and quantity.
export default function VariantsEditor({ attributes, rows, onChange, disabled, errors }) {
  const setRow = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-3" data-testid="variants-editor">
      {attributes.length === 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">No attribute names are available yet. Ask admin to add some, like Size or Colour.</p>
      )}
      {rows.map((row, i) => (
        <div key={i} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 space-y-3" data-testid="variant-row">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-600 dark:text-gray-300">Variant {i + 1}</span>
            {rows.length > 1 && (
              <button type="button" disabled={disabled} onClick={() => onChange(rows.filter((_, j) => j !== i))}
                className="text-xs font-semibold text-rose-500">Remove</button>
            )}
          </div>
          <AttributePairs attributes={attributes} pairs={row.pairs} disabled={disabled} onChange={(pairs) => setRow(i, { pairs })} />
          <div className="grid grid-cols-3 gap-2">
            <input className={field} type="number" min="0" step="0.01" placeholder="Price ৳" value={row.price}
              disabled={disabled} onChange={(e) => setRow(i, { price: e.target.value })} aria-label="Price" autoComplete="off" />
            <input className={field} type="number" min="0" step="0.01" placeholder="Discount ৳" value={row.discount_price}
              disabled={disabled} onChange={(e) => setRow(i, { discount_price: e.target.value })} aria-label="Discount price" autoComplete="off" />
            <input className={field} type="number" min="0" step="1" placeholder="Quantity *" value={row.stock}
              disabled={disabled} onChange={(e) => setRow(i, { stock: e.target.value })} aria-label="Quantity" autoComplete="off" />
          </div>
        </div>
      ))}
      {rows.length < MAX_VARIANTS && (
        <button type="button" disabled={disabled} onClick={() => onChange([...rows, newVariant()])}
          className="text-sm font-semibold text-blue-600 dark:text-blue-400" data-testid="add-variant">+ Add variant</button>
      )}
      {errors.length > 0 && <p className="text-xs text-gray-500 dark:text-gray-400">{errors[0]}</p>}
    </div>
  );
}
