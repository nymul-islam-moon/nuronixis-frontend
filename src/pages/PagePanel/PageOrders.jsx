import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import Layout from "../../components/Layout";
import {
  fetchAllOrders,
  approveOrder,
  deleteOrder,
  markPaymentCorrection,
} from "../../api";

const STATUS_OPTIONS = [
  { value: "all", label: "All Orders" },
  { value: "awaiting_admin_review", label: "Pending Review" },
  { value: "awaiting_payment_correction", label: "Payment Correction" },
  { value: "preorder", label: "Preorder" },
  { value: "confirmed", label: "Confirmed" },
];

const STATUS_BADGE = {
  awaiting_admin_review: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
  awaiting_payment_correction: "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 border-orange-200 dark:border-orange-800/50",
  preorder: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50",
  confirmed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
};

function formatOrderAddress(o) {
  const parts = [
    o.street_address,
    o.union_area,
    o.upazila,
    o.district,
    o.post_code,
    o.landmark,
  ].filter((p) => p && String(p).trim());
  return parts.join(", ");
}

function fmtDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function fmtCurrency(n) {
  if (n === null || n === undefined) return "—";
  return `৳${Number(n).toFixed(2)}`;
}

function fmtWindow(seconds) {
  if (seconds === null || seconds === undefined) return { label: "—", tone: "gray" };
  if (seconds <= 0) return { label: "Closed", tone: "red-strong" };
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const label = h > 0 ? `${h}h ${m}m` : `${m}m`;
  if (seconds < 30 * 60) return { label, tone: "red" };
  if (seconds < 2 * 60 * 60) return { label, tone: "amber" };
  return { label, tone: "green" };
}

const WINDOW_BADGE = {
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 animate-pulse",
  red: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50 animate-pulse",
  "red-strong": "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700 line-through",
  gray: "bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
};

function ConfirmActionModal({ title, description, confirmLabel, tone, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toneClass = tone === "danger"
    ? "bg-rose-600 hover:bg-rose-500 shadow-rose-600/20"
    : "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20";

  async function handleConfirm() {
    setBusy(true);
    setErr("");
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">{description}</p>
        </div>
        {err && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{err}</p>}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className={`flex-1 py-2.5 px-4 rounded-2xl text-white text-xs font-extrabold shadow-md transition-all disabled:opacity-50 active:scale-[0.98] ${toneClass}`}
          >
            {busy ? "…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function OrderDetailsModal({ order, onClose }) {
  const items = order.items || [];
  const itemsSubtotal = items.reduce(
    (s, it) => s + Number(it.price || 0) * Number(it.quantity || 1),
    0,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col p-6 space-y-5">
        <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">Order Details</h3>
            <p className="text-xs font-mono font-bold text-slate-400 mt-0.5">🧾 {order.order_code || "—"}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto text-xs pr-1">
          <section className="space-y-2">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Products</p>
            {items.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No products linked.</p>
            ) : (
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((it, i) => (
                  <div key={i} className="p-3.5 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/30">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{it.product_name}</p>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                        Qty: {it.quantity} × {fmtCurrency(it.price)}
                      </p>
                    </div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      {fmtCurrency(Number(it.price) * Number(it.quantity))}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-1">
              <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Customer</p>
              <p className="font-bold text-slate-900 dark:text-white truncate">{order.customer_name || "—"}</p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{order.customer_phone || "—"}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-1">
              <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Delivery Address</p>
              <p className="font-semibold text-slate-900 dark:text-white break-words line-clamp-2">{formatOrderAddress(order) || "—"}</p>
              {order.delivery_zone && (
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Zone: {order.delivery_zone}</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-1.5">
            <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Payment Information</p>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Payment Method</span>
              <span className="font-bold text-slate-900 dark:text-white capitalize">{order.payment_method || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Transaction ID</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{order.transaction_id || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Payment Phone</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{order.payment_phone || "—"}</span>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-1.5">
            <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
              <span>Items Subtotal</span>
              <span className="font-bold text-slate-900 dark:text-white">{fmtCurrency(itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
              <span>Delivery Charge</span>
              <span className="font-bold text-slate-900 dark:text-white">{fmtCurrency(order.delivery_charge)}</span>
            </div>
            <div className="flex justify-between font-extrabold border-t border-slate-200/80 dark:border-slate-800 pt-2 mt-1 text-slate-900 dark:text-white">
              <span>Total Price</span>
              <span className="text-sm font-black">{fmtCurrency(order.total_price)}</span>
            </div>
          </section>

          <section className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between px-1">
            <span>Status: <strong className="text-slate-800 dark:text-slate-200 uppercase">{order.status}</strong></span>
            <span>PSID: <span className="font-mono">{order.psid?.slice(0, 12)}…</span></span>
          </section>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl shadow-md shadow-brand-600/20 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PageOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [wrongPaymentTarget, setWrongPaymentTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["page-orders", statusFilter],
    queryFn: () => fetchAllOrders(statusFilter),
    refetchInterval: 30_000,
  });

  const orders = useMemo(() => data || [], [data]);

  // Rerender every minute so the Meta window countdown ticks visibly.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  async function onApprove(order) {
    setBusyId(order.id);
    try {
      const res = await approveOrder(order.id);
      setBanner({
        type: res.notified ? "success" : "warn",
        text: res.notified
          ? "Order approved — customer notified."
          : "Order approved, but Meta window is closed so no automated message was sent.",
      });
      qc.invalidateQueries({ queryKey: ["page-orders"] });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(orderId) {
    await deleteOrder(orderId);
    setBanner({ type: "success", text: "Order deleted." });
    qc.invalidateQueries({ queryKey: ["page-orders"] });
  }

  async function onMarkPaymentCorrection(orderId) {
    const res = await markPaymentCorrection(orderId);
    if (res?.meta_window_closed) {
      setBanner({ type: "warn", text: res.message });
      return;
    }
    setBanner({
      type: res.notified ? "success" : "warn",
      text: res.notified
        ? "Customer notified — waiting for corrected payment info."
        : "Order flagged but Meta window is closed; customer was not notified.",
    });
    qc.invalidateQueries({ queryKey: ["page-orders"] });
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-2xl">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-semibold text-amber-300 border border-amber-500/30 mb-3">
                Unified Orders View
              </span>
              <h1 className="text-3xl font-black tracking-tight text-white">Orders</h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                Every order for this page in one place. Filter by status to review pending approvals or audit past orders.
              </p>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-5 py-3 text-xs font-extrabold text-white backdrop-blur-md border border-white/10 active:scale-[0.98] transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl text-xs font-semibold border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300 shadow-sm">
          ⚠️ Confirm orders within 24 hours of submission. Unconfirmed orders are automatically deleted from this list after 24 hours (the customer's Messenger conversation is unaffected).
        </div>

        {banner && (
          <div
            className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between border shadow-sm ${
              banner.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50"
                : banner.type === "warn"
                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50"
            }`}
          >
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="px-2 py-0.5 rounded-lg text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors">
              ✕
            </button>
          </div>
        )}

        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>📋</span> Orders
              {!isLoading && (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                  {orders.length} {orders.length === 1 ? "order" : "orders"}
                </span>
              )}
            </h3>
            <div className="flex items-center gap-2">
              <label
                htmlFor="status-filter"
                className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
              >
                Status
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-4 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="py-16 text-center text-xs font-bold text-slate-400 animate-pulse">
                Loading orders…
              </div>
            ) : orders.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <span className="text-3xl block">📥</span>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  No orders match this filter.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Order</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Customer</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Items</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Total</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">Status</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">Meta Window</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Placed</th>
                    <th className="px-4 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {orders.map((o) => {
                    const items = o.items || [];
                    const itemCount = items.reduce((s, it) => s + Number(it.quantity || 0), 0);
                    const badge = STATUS_BADGE[o.status] || STATUS_BADGE.awaiting_admin_review;
                    const isPending = o.status === "awaiting_admin_review";
                    const isPreorder = o.status === "preorder";
                    const isPaymentCorrection = o.status === "awaiting_payment_correction";
                    const canAct = isPending || isPaymentCorrection;
                    const win = canAct ? fmtWindow(o.messaging_window_remaining_seconds) : null;
                    const windowClosed = win?.tone === "red-strong";
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-4">
                          <div className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            {o.order_code || String(o.id).slice(0, 8)}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{o.customer_name || "—"}</div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{o.customer_phone || ""}</div>
                        </td>
                        <td className="px-4 py-4 text-xs font-medium text-slate-700 dark:text-slate-300 max-w-xs">
                          {items.length === 0 ? (
                            <span className="italic text-slate-400">No items</span>
                          ) : (
                            <div>
                              <div className="truncate font-bold text-slate-900 dark:text-white">
                                {items[0].product_name}
                                {items.length > 1 && (
                                  <span className="text-slate-400 font-normal"> +{items.length - 1} more</span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {itemCount} unit{itemCount === 1 ? "" : "s"}
                                {isPreorder && o.product_stock !== undefined && (
                                  <> · stock: <span className={
                                    o.can_convert
                                      ? "text-emerald-600 dark:text-emerald-400 font-bold"
                                      : "text-rose-600 dark:text-rose-400 font-bold"
                                  }>{o.product_stock}</span></>
                                )}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right text-xs font-extrabold text-slate-900 dark:text-white">
                          {fmtCurrency(o.total_price)}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase tracking-wide ${badge}`}>
                            {o.status?.replace(/_/g, " ") || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          {win ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${WINDOW_BADGE[win.tone]}`}
                              title="Meta 24-hour messaging window remaining"
                            >
                              ⏱ {win.label}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {fmtDate(o.created_at)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setDetailTarget(o)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-extrabold transition-all"
                            >
                              Show
                            </button>
                            {canAct && (
                              <>
                                <button
                                  onClick={() => setDeleteTarget(o)}
                                  className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/50 hover:bg-rose-100 rounded-xl text-xs font-extrabold transition-all"
                                >
                                  Delete
                                </button>
                                {isPending && (
                                  <button
                                    onClick={() => setWrongPaymentTarget(o)}
                                    disabled={windowClosed}
                                    title={windowClosed ? "Meta window closed — customer cannot be messaged" : "Ask customer to resubmit payment info"}
                                    className="px-3 py-1.5 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/80 dark:border-orange-800/50 hover:bg-orange-100 rounded-xl text-xs font-extrabold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    Wrong Payment
                                  </button>
                                )}
                                {isPending && (
                                  <button
                                    onClick={() => onApprove(o)}
                                    disabled={busyId === o.id || windowClosed}
                                    title={windowClosed ? "Meta window closed — customer will not receive automated message" : ""}
                                    className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white rounded-xl text-xs font-extrabold transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-brand-600/20"
                                  >
                                    {busyId === o.id ? "…" : "Approve"}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmActionModal
          title="Delete Order?"
          description={`Order ${deleteTarget.order_code || String(deleteTarget.id).slice(0, 8)} for ${deleteTarget.customer_name || deleteTarget.psid} will be permanently removed along with its items and this customer's saved autofill row.`}
          confirmLabel="Delete"
          tone="danger"
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => onDelete(deleteTarget.id)}
        />
      )}
      {wrongPaymentTarget && (
        <ConfirmActionModal
          title="Ask customer to resubmit payment?"
          description={`We'll message ${wrongPaymentTarget.customer_name || wrongPaymentTarget.psid} the payment form again. The order stays in place — payment fields will be updated when they resubmit within 24 hours.`}
          confirmLabel="Send"
          tone="warning"
          onClose={() => setWrongPaymentTarget(null)}
          onConfirm={() => onMarkPaymentCorrection(wrongPaymentTarget.id)}
        />
      )}
      {detailTarget && (
        <OrderDetailsModal order={detailTarget} onClose={() => setDetailTarget(null)} />
      )}
    </Layout>
  );
}
