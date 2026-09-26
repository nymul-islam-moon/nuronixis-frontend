import { useEffect, useState } from "react";
import { assignSubscription, bundlePackApi } from "../api";

const PAYMENT_METHODS = ["cash", "bkash", "nagad", "bank_transfer", "other"];

function computeGrant(pack, selected) {
  if (!pack) return { messages: 0, slots: 0, days: 0 };
  const skipped = Math.max(0, pack.max_products - selected);
  return {
    messages: pack.base_messages + skipped * pack.msg_per_skipped_product,
    slots: selected,
    days: pack.duration_days,
  };
}

export default function AssignSubscriptionModal({ pageId, pageName, onClose, onSuccess }) {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [packCode, setPackCode] = useState("");
  const [selectedProducts, setSelectedProducts] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [amountBdt, setAmountBdt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    bundlePackApi.list({ offset: 0, limit: 100, onlyActive: true, forPageId: pageId })
      .then((res) => {
        if (cancelled) return;
        const items = res.items ?? res;
        const sorted = [...items].sort((a, b) => a.sort_order - b.sort_order);
        setPacks(sorted);
        if (sorted.length) {
          setPackCode(sorted[0].code);
          setSelectedProducts(sorted[0].max_products);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const pack = packs.find((p) => p.code === packCode) || null;
  const grant = computeGrant(pack, selectedProducts);

  useEffect(() => {
    if (pack) setSelectedProducts(pack.max_products);
  }, [packCode]);   // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e) {
    e.preventDefault();
    if (!pack) return;
    setError(""); setSubmitting(true);
    try {
      const payload = {
        bundle_pack_code: pack.code,
        selected_products: selectedProducts,
        payment_method: paymentMethod,
      };
      if (paymentRef.trim()) payload.payment_ref = paymentRef.trim();
      if (paymentNote.trim()) payload.payment_note = paymentNote.trim();
      if (amountBdt !== "") payload.amount_paid_bdt = Number(amountBdt);
      const result = await assignSubscription(pageId, payload);
      onSuccess?.(result);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="border-b border-gray-100 dark:border-gray-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Assign Subscription
          </h2>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            {pageName ? `Page: ${pageName}` : `Page ID: ${pageId}`}
          </p>
        </div>

        {loading ? (
          <div className="px-6 py-10 text-center text-sm text-gray-500">Loading packs…</div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-3 py-2 text-sm text-red-700 dark:text-red-400">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Bundle Pack<span className="text-red-500 ml-0.5">*</span>
              </label>
              <select value={packCode} onChange={(e) => setPackCode(e.target.value)}
                className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                {packs.map((p) => (
                  <option key={p.code} value={p.code} disabled={p.capacity_blocked || p.worker_slots_blocked || p.worker_demand_blocked}>
                    {p.name} — ৳{p.price_bdt.toLocaleString()} · {p.duration_days}d · up to {p.max_products} products
                    {p.capacity_blocked ? " — server limit reached"
                      : p.worker_slots_blocked ? " — worker slots full"
                      : p.worker_demand_blocked ? " — no workers free" : ""}
                  </option>
                ))}
              </select>
              {pack?.capacity_blocked && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  🔴 {pack.capacity_message || "Server limit reached for this plan."}
                </p>
              )}
              {!pack?.capacity_blocked && pack?.worker_slots_blocked && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  🔴 {pack.worker_slots_message || "This plan's worker slots are full."}
                </p>
              )}
              {!pack?.capacity_blocked && !pack?.worker_slots_blocked && pack?.worker_demand_blocked && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  🔴 {pack.worker_demand_message || "No worker capacity left across all plans."}
                </p>
              )}
              {pack && pack.worker_demand_total != null && !pack.worker_demand_blocked && (
                <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
                  Worker budget: {pack.worker_demand_committed}/{pack.worker_demand_total} committed
                  before this assignment.
                </p>
              )}
            </div>

            {pack && (
              <div>
                <label className="mb-1.5 flex justify-between items-baseline text-sm font-medium text-gray-700 dark:text-gray-400">
                  <span>Product slots: <b className="text-gray-800 dark:text-white/90">{selectedProducts}</b> / {pack.max_products}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    +{pack.msg_per_skipped_product} msg per unused slot
                  </span>
                </label>
                <input autoComplete="off" type="range" min={0} max={pack.max_products} value={selectedProducts}
                  onChange={(e) => setSelectedProducts(Number(e.target.value))}
                  className="w-full" />
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <Stat label="Messages" value={grant.messages.toLocaleString()} />
                  <Stat label="Product slots" value={grant.slots.toLocaleString()} />
                  <Stat label="Server days" value={grant.days} />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  Payment method
                </label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 capitalize">
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{m.replace("_", " ")}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  Amount paid (BDT) — optional
                </label>
                <input autoComplete="off" value={amountBdt} onChange={(e) => setAmountBdt(e.target.value)}
                  placeholder={pack ? String(pack.price_bdt) : ""}
                  type="number" min="0"
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  Payment reference
                </label>
                <input autoComplete="off" value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  Note
                </label>
                <input autoComplete="off" value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose}
                className="h-10 rounded-lg border border-gray-300 dark:border-gray-700 px-4 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                Cancel
              </button>
              <button type="submit" disabled={submitting || !pack || pack.capacity_blocked || pack.worker_slots_blocked || pack.worker_demand_blocked}
                className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
                {submitting ? "Assigning…" : "Assign"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{value}</p>
    </div>
  );
}
