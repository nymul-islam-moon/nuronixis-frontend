// Helpers for the product-variants form. A variant row is
//   { pairs: [{ key: "<attribute key>", value: "<what the owner typed>" }], price, discount_price, stock }

export const MAX_VARIANTS = 30;
export const MAX_VALUE_CHARS = 40;

export const newVariant = () => ({ pairs: [{ key: "", value: "" }], price: "", discount_price: "", stock: "" });

export const pairsToAttrs = (pairs) =>
  Object.fromEntries(pairs.filter((p) => p.key && p.value.trim()).map((p) => [p.key, p.value.trim()]));

export const attrsToPairs = (attrs) => {
  const pairs = Object.entries(attrs || {}).map(([key, value]) => ({ key, value: String(value) }));
  return pairs.length ? pairs : [{ key: "", value: "" }];
};

const label = (attrs) => Object.values(attrs).join(", ");

// The problems the server would reject, found early so the owner sees them next to the row.
export function validateVariants(rows) {
  const errors = [];
  if (rows.length === 0) return ["Add at least one variant."];
  if (rows.length > MAX_VARIANTS) errors.push(`A product can have at most ${MAX_VARIANTS} variants.`);
  const seen = new Set();
  rows.forEach((row, i) => {
    const n = i + 1;
    const attrs = pairsToAttrs(row.pairs);
    if (Object.keys(attrs).length === 0) { errors.push(`Variant ${n}: choose an attribute and type its value.`); return; }
    const keys = row.pairs.map((p) => p.key).filter(Boolean);
    if (new Set(keys).size !== keys.length) errors.push(`Variant ${n}: an attribute is used twice.`);
    if (Object.values(attrs).some((v) => v.length > MAX_VALUE_CHARS)) errors.push(`Variant ${n}: a value can have at most ${MAX_VALUE_CHARS} characters.`);
    const id = label(attrs).toLowerCase();
    if (seen.has(id)) errors.push(`Variant ${n}: "${label(attrs)}" is listed twice.`);
    seen.add(id);
    if (!/^\d+$/.test(String(row.stock ?? "").trim())) errors.push(`Variant ${n}: quantity is required (0 or more).`);
    if (row.price !== "" && row.discount_price !== "" && Number(row.discount_price) >= Number(row.price)) {
      errors.push(`Variant ${n}: the discount price must be less than the price.`);
    }
  });
  return errors;
}

export const variantsToPayload = (rows) =>
  rows.map((row) => ({
    attrs: pairsToAttrs(row.pairs),
    price: row.price !== "" ? parseFloat(row.price) : null,
    discount_price: row.discount_price !== "" ? parseFloat(row.discount_price) : null,
    stock: parseInt(row.stock, 10),
  }));

// Rows (one per variant) -> one entry per product, in the order the products first appear.
// A row without a group key (an older product) is its own product.
export function groupProducts(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.page_id || ""}:${row.group_key || row.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.values()].map((items) => {
    const first = items[0];
    const prices = items.map((r) => (r.discount_price ?? r.price)).filter((p) => p != null).map(Number);
    return {
      key: `${first.page_id || ""}:${first.group_key || first.id}`,
      rows: items,
      first,
      code: first.code ?? null,
      name: first.base_name || first.product_name,
      isVariant: items.some((r) => Object.keys(r.variant_attrs || {}).length > 0),
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
    };
  });
}

export const variantLabel = (row) => Object.values(row.variant_attrs || {}).join(", ");

export const priceRange = (g) =>
  g.minPrice == null ? "—" : g.minPrice === g.maxPrice ? `৳${Math.round(g.minPrice)}` : `৳${Math.round(g.minPrice)}–${Math.round(g.maxPrice)}`;
