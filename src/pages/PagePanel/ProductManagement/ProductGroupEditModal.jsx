import { useMemo, useState } from "react";
import { Modal, ModalHeader, ModalFooter } from "../../../components/Modal";
import { saveProductGroup } from "../../../api";
import { valueLabel } from "../../../utils/productGroups";

const EDITABLE = ["pending", "rejected", "failed"];
const input = "w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40";
const label = "block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1";

const numOrNull = (v) => (v === "" || v == null ? null : Number(v));
const str = (v) => (v == null ? "" : String(v));

function initialState(group, suggestedName) {
  const editable = group.rows.filter((r) => EDITABLE.includes(r.review_status));
  const locked = group.rows.filter((r) => !EDITABLE.includes(r.review_status));
  const first = editable[0] || group.rows[0];
  const keys = [...new Set(group.rows.flatMap((r) => Object.keys(r.variant_attrs || {})))];
  const mode = keys.length === 0 ? "plain" : keys.length === 1 ? "chips" : "fixed";
  return {
    editable, locked, mode,
    attrKey: keys[0] || "",
    name: suggestedName || group.name,
    shared: { post_link: first.post_link || "", category: first.category || "", description: first.description || "" },
    plain: { price: str(first.price), discount_price: str(first.discount_price), stock: str(first.stock) },
    variants: editable.filter((r) => Object.keys(r.variant_attrs || {}).length).map((r) => ({
      id: r.id, attrs: r.variant_attrs, value: valueLabel(r),
      price: str(r.price), discount_price: str(r.discount_price), stock: str(r.stock),
    })),
  };
}

export default function ProductGroupEditModal({ group, attributes, suggestedName, onClose, onSaved }) {
  const init = useMemo(() => initialState(group, suggestedName), [group, suggestedName]);
  const [name, setName] = useState(init.name);
  const [shared, setShared] = useState(init.shared);
  const [plain, setPlain] = useState(init.plain);
  const [attrKey, setAttrKey] = useState(init.attrKey);
  const [variants, setVariants] = useState(init.variants);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const mode = init.mode === "fixed" ? "fixed" : attrKey ? "chips" : "plain";
  const lockedValues = init.locked.map((r) => valueLabel(r).toLowerCase());
  const attrName = attributes.find((a) => a.key === attrKey)?.name || attrKey;

  const addValues = (text) => {
    const have = new Set([...variants.map((v) => v.value.toLowerCase()), ...lockedValues]);
    const added = [];
    for (const raw of text.split(",")) {
      const value = raw.trim();
      if (!value || have.has(value.toLowerCase())) continue;
      have.add(value.toLowerCase());
      const like = variants[0] || {};
      added.push({ id: null, value, price: like.price || "", discount_price: "", stock: "" });
    }
    if (added.length) setVariants((v) => [...v, ...added]);
    setDraft("");
  };

  const setVariant = (i, field, val) => setVariants((v) => v.map((x, j) => (j === i ? { ...x, [field]: val } : x)));
  const removeVariant = (i) => setVariants((v) => v.filter((_, j) => j !== i));

  const save = async () => {
    setError("");
    if (!name.trim()) return setError("Product name is required.");
    if (!shared.post_link.trim()) return setError("Post link is required.");
    if (mode !== "plain" && variants.length === 0 && init.locked.length === 0) {
      return setError(`Add at least one ${attrName || "value"}, or delete the product.`);
    }
    const rows = mode === "plain" ? [plain] : variants;
    if (rows.some((r) => r.stock === "" || Number.isNaN(Number(r.stock)))) return setError("Quantity is required for every variant.");
    const body = {
      product_name: name.trim(), post_link: shared.post_link.trim(),
      category: shared.category.trim() || null, description: shared.description.trim() || null,
    };
    if (mode === "plain") {
      Object.assign(body, { price: numOrNull(plain.price), discount_price: numOrNull(plain.discount_price),
        stock: parseInt(plain.stock, 10), variants: [] });
    } else {
      body.variants = variants.map((v) => ({
        id: v.id || undefined,
        attrs: mode === "fixed" && v.attrs ? v.attrs : { [attrKey]: v.value },
        price: numOrNull(v.price), discount_price: numOrNull(v.discount_price), stock: parseInt(v.stock, 10),
      }));
    }
    setSaving(true);
    try {
      await saveProductGroup(group.rows[0].id, body);
      onSaved();
    } catch (err) {
      setError(err.message || "Failed to save the product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={saving ? () => {} : onClose} size="2xl">
      <ModalHeader title="Edit product" onClose={onClose} />
      <div className="space-y-4" data-testid="group-edit">
        {suggestedName && (
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3 py-2">
            Name set to <strong>{suggestedName}</strong>. Saving adds these variants to that product, so they count as one product.
          </p>
        )}
        <div>
          <label className={label}>Product name *</label>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} data-testid="group-name" />
          <p className="text-[11px] text-gray-400 mt-1">Use the exact name of another product to add these variants to it.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={label}>Post link *</label>
            <input className={input} value={shared.post_link} onChange={(e) => setShared({ ...shared, post_link: e.target.value })} />
          </div>
          <div>
            <label className={label}>Category</label>
            <input className={input} value={shared.category} onChange={(e) => setShared({ ...shared, category: e.target.value })} />
          </div>
        </div>
        <div>
          <label className={label}>Description</label>
          <textarea className={input} rows={2} value={shared.description} onChange={(e) => setShared({ ...shared, description: e.target.value })} />
        </div>

        {init.mode !== "fixed" && (
          <div>
            <label className={label}>Attribute</label>
            <select className={input} value={attrKey} onChange={(e) => setAttrKey(e.target.value)} data-testid="group-attr">
              <option value="" disabled={group.rows.length > 1}>No variants</option>
              {attributes.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
            </select>
          </div>
        )}

        {mode === "plain" && (
          <div className="grid grid-cols-3 gap-3">
            <div><label className={label}>Price (৳)</label><input className={input} type="number" value={plain.price} onChange={(e) => setPlain({ ...plain, price: e.target.value })} /></div>
            <div><label className={label}>Discount price</label><input className={input} type="number" value={plain.discount_price} onChange={(e) => setPlain({ ...plain, discount_price: e.target.value })} /></div>
            <div><label className={label}>Quantity *</label><input className={input} type="number" value={plain.stock} onChange={(e) => setPlain({ ...plain, stock: e.target.value })} /></div>
          </div>
        )}

        {mode !== "plain" && (
          <div>
            <label className={label}>{mode === "chips" ? `${attrName} values` : "Variants"}</label>
            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
              {init.locked.map((r) => (
                <span key={r.id} title={`In ${r.review_status} — cannot be changed here`}
                  className="px-2 py-0.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                  🔒 {valueLabel(r)}
                </span>
              ))}
              {variants.map((v, i) => (
                <span key={`${v.id || "new"}-${i}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300" data-testid="value-chip">
                  {v.value}
                  <button type="button" onClick={() => removeVariant(i)} className="hover:text-rose-500" aria-label={`Remove ${v.value}`}>×</button>
                </span>
              ))}
              {mode === "chips" && (
                <input
                  className="flex-1 min-w-[140px] bg-transparent text-sm text-gray-800 dark:text-gray-100 focus:outline-none px-1 py-0.5"
                  placeholder="Type values, comma separated…" value={draft} data-testid="value-input"
                  onChange={(e) => (e.target.value.includes(",") ? addValues(e.target.value) : setDraft(e.target.value))}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addValues(draft); } }}
                  onBlur={() => draft.trim() && addValues(draft)}
                />
              )}
            </div>
            {variants.length > 0 && (
              <div className="mt-3 space-y-2">
                <div className="hidden sm:grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 text-[11px] font-semibold text-gray-400 px-1">
                  <span>Variant</span><span>Price (৳)</span><span>Discount price</span><span>Quantity *</span>
                </div>
                {variants.map((v, i) => (
                  <div key={`row-${v.id || "new"}-${i}`} className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1fr_1fr] gap-2 items-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate col-span-2 sm:col-span-1">{v.value}</span>
                    {[["price", "Price (৳)", "Price"], ["discount_price", "Discount price", "Discount"], ["stock", "Quantity *", "Qty"]].map(([field, title, hint]) => (
                      <label key={field} className="block">
                        <span className="sm:hidden block text-[11px] font-semibold text-gray-400 mb-0.5">{title}</span>
                        <input className={input} type="number" placeholder={hint} value={v[field]} onChange={(e) => setVariant(i, field, e.target.value)} />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="text-sm font-medium text-rose-600 dark:text-rose-400" data-testid="group-error">{error}</p>
        )}
      </div>
      <ModalFooter>
        <button type="button" onClick={onClose} disabled={saving}
          className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
          Cancel
        </button>
        <button type="button" onClick={save} disabled={saving} data-testid="group-save"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-sm font-semibold text-white">
          {saving ? "Saving…" : "Save product"}
        </button>
      </ModalFooter>
    </Modal>
  );
}
