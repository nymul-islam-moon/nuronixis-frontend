// Group upload rows into products: every variant of a product shares its group_key.

export const groupOf = (p) => p.group_key || p.id;

const STATUS_ORDER = { rejected: 0, failed: 1, pending: 2, submitted: 3, processing: 4, live: 5 };

/** [{ key, name, code, rows, statuses: {status: count} }] in the order rows first appear. */
export function groupUploads(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = groupOf(r);
    if (!groups.has(key)) {
      groups.set(key, { key, name: r.base_name || r.product_name, code: r.code ?? null, rows: [], statuses: {} });
    }
    const g = groups.get(key);
    g.rows.push(r);
    g.statuses[r.review_status] = (g.statuses[r.review_status] || 0) + 1;
    if (g.code == null && r.code != null) g.code = r.code;
  }
  return [...groups.values()];
}

/** The status that needs the owner's attention first: rejected, failed, then pending... */
export function leadStatus(group) {
  return Object.keys(group.statuses).sort((a, b) => (STATUS_ORDER[a] ?? 9) - (STATUS_ORDER[b] ?? 9))[0];
}

/** A row's variant label: its attribute values joined. */
export const valueLabel = (row) => Object.values(row.variant_attrs || {}).join(", ");

const norm = (s) => (s || "").toLowerCase().replace(/[^a-z0-9ঀ-৿]+/g, "");

function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = cur;
    }
  }
  return prev[b.length];
}

/** {group key: name of a different product whose name is almost the same} — a likely misspelling. */
export function lookAlikes(groups) {
  const out = {};
  const named = groups.map((g) => ({ g, n: norm(g.name) })).filter((x) => x.n.length >= 4);
  for (const a of named) {
    for (const b of named) {
      if (a.g.key === b.g.key) continue;
      if (a.n === b.n || distance(a.n, b.n) <= 2) {
        // Point the smaller product at the bigger one (the misspelling is usually the odd one out).
        if (a.g.rows.length < b.g.rows.length || (a.g.rows.length === b.g.rows.length && a.g.key > b.g.key)) {
          out[a.g.key] = b.g.name;
        }
      }
    }
  }
  return out;
}

/** How many products (not variant rows) among these rows, optionally only rows passing `keep`. */
export function countProducts(rows, keep = () => true) {
  return new Set((rows || []).filter(keep).map(groupOf)).size;
}

/** Products for the Products table: [{ key, name, code, rows, hasOptions }], one per product (its variants in
 *  `rows`), in the order the rows come. A product with a single row (no options, or only one) is a plain row. */
export function groupProducts(rows) {
  const groups = new Map();
  for (const r of rows || []) {
    const key = groupOf(r);
    if (!groups.has(key)) groups.set(key, { key, name: r.base_name || r.product_name, code: r.code ?? null, rows: [] });
    const g = groups.get(key);
    g.rows.push(r);
    if (g.code == null && r.code != null) g.code = r.code;
  }
  return [...groups.values()].map((g) => ({ ...g, hasOptions: g.rows.length > 1 }));   // one option: a plain row
}
