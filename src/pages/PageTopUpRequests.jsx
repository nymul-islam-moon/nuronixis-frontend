import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { usePageAuthGuard } from "../hooks/useAuthGuard";
import {
  fetchPageServerTiers, fetchPageProductPacks, fetchPageMessagePacks,
  createTopUpRequest, listMyTopUpRequests, cancelMyTopUpRequest,
  downloadMyInvoicePdf,
} from "../api";

const PAGE_SIZE = 25;
const SKU_TYPES = [
  { key: "server_access", label: "Server Access" },
  { key: "product_pack",  label: "Product Pack"  },
  { key: "message_pack",  label: "Message Pack"  },
];
const PAYMENT_METHODS = [
  { key: "bkash",         label: "bKash"          },
  { key: "nagad",         label: "Nagad"          },
  { key: "bank_transfer", label: "Bank Transfer"  },
  { key: "cash",          label: "Cash"           },
  { key: "other",         label: "Other"          },
];
const STATUS_STYLES = {
  pending:   "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  approved:  "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300",
  rejected:  "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
  cancelled: "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-300",
};

function taka(cents) {
  if (cents == null) return "—";
  return `৳${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}


export default function PageTopUpRequests() {
  usePageAuthGuard();
  const qc = useQueryClient();

  const [skuType, setSkuType] = useState("server_access");
  const [skuRefId, setSkuRefId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bkash");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState(null);
  const [offset, setOffset] = useState(0);

  const tiersQ = useQuery({ queryKey: ["page-catalog", "server_access"], queryFn: fetchPageServerTiers });
  const packsQ = useQuery({ queryKey: ["page-catalog", "product_pack"],  queryFn: fetchPageProductPacks });
  const msgsQ  = useQuery({ queryKey: ["page-catalog", "message_pack"],  queryFn: fetchPageMessagePacks });

  const skuOptions = useMemo(() => {
    if (skuType === "server_access") return tiersQ.data ?? [];
    if (skuType === "product_pack")  return packsQ.data ?? [];
    return msgsQ.data ?? [];
  }, [skuType, tiersQ.data, packsQ.data, msgsQ.data]);

  const listQ = useQuery({
    queryKey: ["page-topup-requests", offset],
    queryFn: () => listMyTopUpRequests({ offset, limit: PAGE_SIZE }),
    keepPreviousData: true,
  });

  const createMut = useMutation({
    mutationFn: createTopUpRequest,
    onSuccess: () => {
      setFlash({ kind: "ok", text: "Top-up request submitted. Admin will review shortly." });
      setSkuRefId(""); setAmount(""); setRef(""); setNote("");
      qc.invalidateQueries({ queryKey: ["page-topup-requests"] });
    },
    onError: (e) => setFlash({ kind: "err", text: e.message || "Submission failed." }),
  });

  const cancelMut = useMutation({
    mutationFn: cancelMyTopUpRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["page-topup-requests"] }),
    onError: (e) => setFlash({ kind: "err", text: e.message || "Cancel failed." }),
  });

  const submit = (e) => {
    e.preventDefault();
    setFlash(null);
    const cents = Math.round(Number(amount) * 100);
    if (!skuRefId) { setFlash({ kind: "err", text: "Pick a SKU option." }); return; }
    if (!cents || cents <= 0) { setFlash({ kind: "err", text: "Amount must be greater than zero." }); return; }
    createMut.mutate({
      sku_type: skuType, sku_ref_id: skuRefId, amount_paid_cents: cents,
      payment_method: method, payment_ref: ref || null, payment_note: note || null,
    });
  };

  const changeSkuType = (t) => { setSkuType(t); setSkuRefId(""); };
  const items = listQ.data?.items ?? [];
  const total = listQ.data?.total ?? 0;

  return (
    <Layout>
      <div className="mx-auto max-w-[1200px] space-y-5">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Request Top-up</h2>

        {flash && (
          <div className={`rounded-lg border px-4 py-3 text-sm ${
            flash.kind === "ok"
              ? "border-green-200 bg-green-50 text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          }`}>{flash.text}</div>
        )}

        <form onSubmit={submit}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">SKU type</label>
            <div className="flex flex-wrap gap-2">
              {SKU_TYPES.map((t) => (
                <button type="button" key={t.key} onClick={() => changeSkuType(t.key)}
                        className={`rounded-lg border px-3 py-1.5 text-sm ${
                          skuType === t.key
                            ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                            : "border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        }`}>{t.label}</button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">SKU option</label>
              <select value={skuRefId} onChange={(e) => setSkuRefId(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                <option value="">— pick one —</option>
                {skuOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.display_name} · {taka(s.price_cents)}
                    {s.duration_days ? ` · ${s.duration_days}d` : ""}
                    {s.product_slots ? ` · ${s.product_slots} slots` : ""}
                    {s.messages ? ` · ${s.messages.toLocaleString()} msgs` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Amount paid (৳)</label>
              <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                     placeholder="e.g. 1500.00"
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Payment method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                {PAYMENT_METHODS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Transaction / reference (optional)</label>
              <input type="text" value={ref} onChange={(e) => setRef(e.target.value)}
                     placeholder="e.g. bKash TrxID 8H74A2K19"
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Note to admin (optional)</label>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={createMut.isPending}
                    className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
              {createMut.isPending ? "Submitting…" : "Submit request"}
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {listQ.isFetching ? "Loading…" : `${total} request(s)`}
            </span>
            {total > PAGE_SIZE && (
              <div className="flex items-center gap-2">
                <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">← Newer</button>
                <span className="text-xs text-gray-500">{offset + 1}–{Math.min(offset + PAGE_SIZE, total)}</span>
                <button disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)}
                        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">Older →</button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">SKU type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Admin note</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && !listQ.isFetching ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No requests yet.</td></tr>
                ) : items.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.sku_type}</td>
                    <td className="px-4 py-3 text-gray-800 dark:text-white/90">{taka(r.amount_paid_cents)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.payment_method}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500 dark:text-gray-400">{r.payment_ref || <span className="text-gray-400">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[r.status] || ""}`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 max-w-[240px] truncate" title={r.admin_note || ""}>
                      {r.admin_note || <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status === "pending" && (
                        <button onClick={() => cancelMut.mutate(r.id)} disabled={cancelMut.isPending}
                                className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
                          Cancel
                        </button>
                      )}
                      {r.status === "approved" && r.created_purchase_id && (
                        <button
                          onClick={async () => {
                            try { await downloadMyInvoicePdf(r.created_purchase_id); }
                            catch (e) { alert(e.message); }
                          }}
                          className="rounded border border-brand-200 px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-300 dark:hover:bg-brand-500/10">
                          Invoice PDF
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
