import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { fetchPendingOrders, approveOrder, rejectOrder } from "../api";

// S8.M11 — page-owner pending-order queue with Meta 24-h window countdown.
// Row turns amber when window < 2h, red when < 30 min, disabled when closed.

function _fmtWindow(seconds) {
  if (seconds === null || seconds === undefined) return { label: "—", tone: "gray" };
  if (seconds <= 0) return { label: "closed", tone: "red-strong" };
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const label = h > 0 ? `${h}h ${m}m` : `${m}m`;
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
    setBusy(true); setErr("");
    try {
      await onSubmit(order.id, note.trim());
      onClose();
    } catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Reject order</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Note is sent to <span className="font-medium">{order.customer_name || order.psid}</span> as the rejection reason.
          </p>
        </div>
        <div className="px-6 py-4">
          <textarea
            value={note} onChange={(e) => setNote(e.target.value)}
            rows={4} placeholder="Reason (min 5 characters)…"
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white"
          />
          {err && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{err}</p>}
        </div>
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy}
                  className="h-10 px-4 rounded-lg border border-gray-300 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
          <button type="submit" disabled={!valid || busy}
                  className="h-10 px-4 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium disabled:opacity-50">
            {busy ? "Rejecting…" : "Reject"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function PagePendingOrders() {
  const qc = useQueryClient();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [banner, setBanner] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["page-pending-orders"],
    queryFn: () => fetchPendingOrders(),
    refetchInterval: 30_000,
  });

  // Rerender every minute so the countdown ticks visibly.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60_000);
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
    } catch (e) { setBanner({ type: "error", text: e.message }); }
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
      <div className="mx-auto max-w-screen-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Pending Orders</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Awaiting your review. Approve or reject before the Meta 24-h messaging window closes.
            </p>
          </div>
          <button onClick={refetch}
                  className="h-10 px-4 rounded-lg border border-gray-300 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
            Refresh
          </button>
        </div>

        {banner && (
          <div className={`px-4 py-3 rounded-lg text-sm ${
            banner.type === "success"
              ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
              : banner.type === "warn"
              ? "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400"
              : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
          }`}>{banner.text}</div>
        )}

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Loading…</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              📥 Nothing to review — no orders currently awaiting your approval.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-white/[0.03] text-xs text-gray-500 dark:text-gray-400 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Address</th>
                  <th className="px-4 py-3 text-left">Payment</th>
                  <th className="px-4 py-3 text-right">Charge</th>
                  <th className="px-4 py-3 text-center">Meta window</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((o) => {
                  const w = _fmtWindow(o.messaging_window_remaining_seconds);
                  const closed = w.tone === "red-strong";
                  const toneCls = {
                    "green": "text-green-700 dark:text-green-400",
                    "amber": "text-amber-700 dark:text-amber-400 font-medium",
                    "red": "text-red-700 dark:text-red-400 font-semibold",
                    "red-strong": "text-red-700 dark:text-red-400 line-through",
                    "gray": "text-gray-500 dark:text-gray-400",
                  }[w.tone];
                  return (
                    <tr key={o.id} className="border-t border-gray-100 dark:border-gray-800">
                      <td className="px-4 py-3">
                        <div className="text-gray-900 dark:text-white font-medium">{o.customer_name || "(no name)"}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{o.customer_phone || "—"}</div>
                        <div className="text-xs text-gray-400 dark:text-gray-500 font-mono">PSID: {o.psid.slice(0, 12)}…</div>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300 max-w-xs">
                        <div>{o.customer_address || "—"}</div>
                        {o.delivery_zone && <div className="text-xs text-gray-400">Zone: {o.delivery_zone}</div>}
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        <div className="text-xs">Txn: <span className="font-mono">{o.transaction_id || "—"}</span></div>
                        <div className="text-xs">Payer: <span className="font-mono">{o.payer_phone || "—"}</span></div>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                        {o.delivery_charge !== null && o.delivery_charge !== undefined ? `৳${Number(o.delivery_charge).toFixed(2)}` : "—"}
                      </td>
                      <td className={`px-4 py-3 text-center text-xs ${toneCls}`}>{w.label}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => setRejectTarget(o)}
                                  className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10">
                            Reject
                          </button>
                          <button onClick={() => onApprove(o)} disabled={closed}
                                  title={closed ? "Meta window closed — customer will not receive automated message" : ""}
                                  className="h-8 px-3 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed">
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

      {rejectTarget && (
        <RejectModal
          order={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onSubmit={onReject}
        />
      )}
    </Layout>
  );
}
