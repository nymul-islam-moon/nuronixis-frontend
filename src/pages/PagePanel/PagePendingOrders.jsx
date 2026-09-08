import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import Layout from "../../components/Layout";
import { fetchPendingOrders, approveOrder, rejectOrder } from "../../api";

// Compose the structured BD address fields into a single display line.
// Order matches the backend `compose_address` helper so admin / customer
// see the same string.
function formatOrderAddress(order) {
  const parts = [
    order.street_address,
    order.union_area,
    order.upazila,
    order.district,
    order.post_code,
    order.landmark,
  ].filter((p) => p && String(p).trim());
  return parts.join(", ");
}

function _fmtWindow(seconds) {
  if (seconds === null || seconds === undefined) return { label: "—", tone: "gray" };
  if (seconds <= 0) return { label: "Closed", tone: "red-strong" };
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const label = h > 0 ? `${h}h ${m}m remaining` : `${m}m remaining`;
  if (seconds < 30 * 60) return { label, tone: "red" };
  if (seconds < 2 * 60 * 60) return { label, tone: "amber" };
  return { label, tone: "green" };
}

function RejectModal({ order, onClose, onSubmit }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const valid = note.trim().length >= 5;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setErr("");
    try {
      await onSubmit(order.id, note.trim());
      onClose();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="shrink-0 w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/50 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">Reject Order</h3>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Note sent to <span className="text-slate-800 dark:text-slate-200 font-bold">{order.customer_name || order.psid}</span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <textarea
            autoComplete="off"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder="Provide a reason for rejection (min 5 characters)…"
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-4 py-3 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all placeholder:text-slate-400"
          />
          {err && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{err}</p>}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!valid || busy}
            className="flex-1 py-2.5 px-4 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white text-xs font-extrabold shadow-md shadow-rose-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Rejecting…
              </>
            ) : (
              "Confirm Rejection"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

function _fmt(n) {
  if (n === null || n === undefined) return "—";
  return `৳${Number(n).toFixed(2)}`;
}

function OrderDetailsModal({ order, onClose }) {
  const items = order.items || [];
  const itemsSubtotal = items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1), 0);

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
              <p className="text-xs text-slate-500 italic">No product linked to this order.</p>
            ) : (
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((it, i) => (
                  <div key={i} className="p-3.5 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/30">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{it.product_name}</p>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                        Qty: {it.quantity} × {_fmt(it.price)}
                      </p>
                    </div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      {_fmt(Number(it.price) * Number(it.quantity))}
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
              <span className="text-slate-500 dark:text-slate-400 font-medium">Transaction ID</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{order.transaction_id || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Payer Phone</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{order.payer_phone || "—"}</span>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-1.5">
            <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
              <span>Items Subtotal</span>
              <span className="font-bold text-slate-900 dark:text-white">{_fmt(itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
              <span>Delivery Charge</span>
              <span className="font-bold text-slate-900 dark:text-white">{_fmt(order.delivery_charge)}</span>
            </div>
            <div className="flex justify-between font-extrabold border-t border-slate-200/80 dark:border-slate-800 pt-2 mt-1 text-slate-900 dark:text-white">
              <span>Total Price</span>
              <span className="text-sm font-black">{_fmt(order.total_price)}</span>
            </div>
          </section>

          <section className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between px-1">
            <span>
              Status: <strong className="text-slate-800 dark:text-slate-200 uppercase">{order.status}</strong>
            </span>
            <span>
              PSID: <span className="font-mono">{order.psid?.slice(0, 12)}…</span>
            </span>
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

export default function PagePendingOrders() {
  const qc = useQueryClient();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [banner, setBanner] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["page-pending-orders"],
    queryFn: () => fetchPendingOrders(),
    refetchInterval: 30_000,
  });

  // Rerender every minute so the countdown ticks visibly.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const items = data?.items || [];

  async function onApprove(order) {
    try {
      const res = await approveOrder(order.id);
      setBanner({
        type: res.notified ? "success" : "warn",
        text: res.notified
          ? `Order approved — customer notified.`
          : `Order approved, but Meta window is closed so no automated message was sent.`,
      });
      qc.invalidateQueries({ queryKey: ["page-pending-orders"] });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    }
  }

  async function onReject(orderId, note) {
    const res = await rejectOrder(orderId, note);
    setBanner({
      type: res.notified ? "success" : "warn",
      text: res.notified
        ? `Order rejected — customer notified with your note.`
        : `Order rejected, but Meta window is closed so no automated message was sent.`,
    });
    qc.invalidateQueries({ queryKey: ["page-pending-orders"] });
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Hero Banner Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-2xl">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-semibold text-amber-300 border border-amber-500/30 mb-3">
                Meta 24h Window Queue
              </span>
              <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-2">
                Pending Orders
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                Review and process customer orders before the Meta Messenger 24-hour communication window expires.
              </p>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-5 py-3 text-xs font-extrabold text-white backdrop-blur-md border border-white/10 active:scale-[0.98] transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh Orders
            </button>
          </div>
        </div>

        {/* Notification Banner */}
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
            <button
              onClick={() => setBanner(null)}
              className="px-2 py-0.5 rounded-lg text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
            >
              ✕
            </button>
          </div>
        )}

        {/* Orders Table Container */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>⏳</span> Pending Queue
              {!isLoading && (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                  {items.length} {items.length === 1 ? "order" : "orders"}
                </span>
              )}
            </h3>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="py-16 text-center text-xs font-bold text-slate-400 animate-pulse">
                Loading pending orders…
              </div>
            ) : items.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <span className="text-3xl block">📥</span>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Nothing to review — no orders currently awaiting your approval.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Delivery Address</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Payment Details</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Delivery Charge</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">Meta Window</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {items.map((o) => {
                    const w = _fmtWindow(o.messaging_window_remaining_seconds);
                    const closed = w.tone === "red-strong";

                    const badgeStyle = {
                      green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
                      amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 animate-pulse",
                      red: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50 animate-pulse",
                      "red-strong": "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700 line-through",
                      gray: "bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
                    }[w.tone];

                    return (
                      <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-xs text-slate-900 dark:text-white">{o.customer_name || "(No name)"}</div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{o.customer_phone || "—"}</div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">PSID: {o.psid?.slice(0, 12)}…</div>
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300 max-w-xs">
                          <div className="truncate">{formatOrderAddress(o) || "—"}</div>
                          {o.delivery_zone && (
                            <div className="text-[10px] font-semibold text-slate-400 mt-0.5">Zone: {o.delivery_zone}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                          <div>
                            Txn: <span className="font-mono font-bold text-slate-900 dark:text-white">{o.transaction_id || "—"}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Payer: <span className="font-mono">{o.payer_phone || "—"}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-extrabold text-right text-slate-900 dark:text-white">
                          {o.delivery_charge !== null && o.delivery_charge !== undefined
                            ? `৳${Number(o.delivery_charge).toFixed(2)}`
                            : "—"}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${badgeStyle}`}>
                            <span>⏱</span> {w.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setDetailTarget(o)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-extrabold transition-all"
                            >
                              Show
                            </button>
                            <button
                              onClick={() => setRejectTarget(o)}
                              className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/50 hover:bg-rose-100 rounded-xl text-xs font-extrabold transition-all"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => onApprove(o)}
                              disabled={closed}
                              title={closed ? "Meta window closed — customer will not receive automated message" : ""}
                              className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white rounded-xl text-xs font-extrabold transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-brand-600/20"
                            >
                              Approve
                            </button>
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

      {rejectTarget && (
        <RejectModal order={rejectTarget} onClose={() => setRejectTarget(null)} onSubmit={onReject} />
      )}
      {detailTarget && (
        <OrderDetailsModal order={detailTarget} onClose={() => setDetailTarget(null)} />
      )}
    </Layout>
  );
}