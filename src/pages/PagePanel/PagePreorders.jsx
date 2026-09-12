import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "../../components/Layout";
import { fetchPreorderOrders, convertPreorderOrder } from "../../api";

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

export default function PagePreorders() {
  const qc = useQueryClient();
  const [banner, setBanner] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["page-preorders"],
    queryFn: fetchPreorderOrders,
    refetchInterval: 30_000,
  });

  const orders = data || [];

  async function handleConvert(order) {
    setBusyId(order.id);
    try {
      const line = order.items?.[0] || {};
      await convertPreorderOrder(order.id);
      setBanner({
        type: "success",
        text: `Converted preorder for "${line.product_name || "product"}" to a normal order — now awaiting your approval.`,
      });
      qc.invalidateQueries({ queryKey: ["page-preorders"] });
      qc.invalidateQueries({ queryKey: ["page-pending-orders"] });
      qc.invalidateQueries({ queryKey: ["PAGE_PRODUCTS"] });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-2xl">
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-semibold text-amber-300 border border-amber-500/30 mb-3">
                FIFO Preorder Queue
              </span>
              <h1 className="text-3xl font-black tracking-tight text-white">Preorders</h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                Refills auto-fulfill the head of the queue. Use Convert to override FIFO for a specific order when stock allows.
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

        {banner && (
          <div
            className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between border shadow-sm ${
              banner.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50"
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
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>📦</span> Queue
              {!isLoading && (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                  {orders.length} {orders.length === 1 ? "order" : "orders"}
                </span>
              )}
            </h3>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="py-16 text-center text-xs font-bold text-slate-400 animate-pulse">
                Loading preorders…
              </div>
            ) : orders.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <span className="text-3xl block">✅</span>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  No preorders. All orders are fully stocked.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Order</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Product</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Qty</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Stock</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Placed</th>
                    <th className="px-6 py-3.5 text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {orders.map((order) => {
                    const line = order.items?.[0] || {};
                    const qty = Number(line.quantity ?? 0);
                    const stock = Number(order.product_stock ?? 0);
                    const canConvert = !!order.can_convert && busyId !== order.id;
                    const short = Math.max(0, qty - stock);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            {order.order_code || String(order.id).slice(0, 8)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-xs">
                            {line.product_name || "—"}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-xs font-extrabold text-slate-900 dark:text-white">
                          {qty}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={`text-xs font-bold ${
                            stock >= qty
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}>
                            {stock}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {order.customer_name || "—"}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {order.customer_phone || ""}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {fmtDate(order.created_at)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleConvert(order)}
                            disabled={!canConvert}
                            title={
                              order.can_convert
                                ? "Convert this preorder to a normal order"
                                : `Refill ${short} more to enable`
                            }
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                              canConvert
                                ? "bg-amber-500 hover:bg-amber-400 text-white shadow-md shadow-amber-500/20 active:scale-[0.98]"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed"
                            }`}
                          >
                            {busyId === order.id ? "Converting…" : "Convert"}
                          </button>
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
    </Layout>
  );
}
