import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/Layout";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { fetchSavedCustomers, deleteSavedCustomer, cleanUpSavedCustomers } from "../../api";

const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";

// Page panel → Saved customers: name, phone and address kept from orders you approved, so
// returning customers don't retype them. Remove one customer or clean up all.
export default function SavedCustomers() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const saved = useQuery({ queryKey: ["page-saved-customers"], queryFn: fetchSavedCustomers });
  const [removeTarget, setRemoveTarget] = useState(null);
  const [cleanOpen, setCleanOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["page-saved-customers"] });

  async function run(action, done, close) {
    setBusy(true); setError(null);
    try {
      await action();
      setNotice(done); close(); refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const items = saved.data?.items || [];
  const max = saved.data?.max ?? 1000;

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Saved customers</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            When you approve an order, the customer's name, phone and address are saved here so they don't retype them next time.
            Up to {max.toLocaleString()} customers; the oldest are removed first. These details are also in your Messenger inbox, so you can keep or remove them as you like.
          </p>
          {saved.data && !saved.data.remember && (
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300" data-testid="remember-off">
              Remembering is switched off, so nothing new is saved. You can turn it on in <Link to="/page/business-info/edit" className="underline">Business info</Link>.
            </p>
          )}
        </div>

        <SuccessAlert message={notice} />
        <ErrorAlert message={error || (saved.error && saved.error.message)} />

        <section className={`${card} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">
              Saved <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400" data-testid="saved-count">{items.length} / {max.toLocaleString()}</span>
            </h2>
            <button
              type="button" data-testid="clean-up" disabled={items.length === 0}
              onClick={() => setCleanOpen(true)}
              className="h-9 rounded-xl border border-rose-200 px-3.5 text-xs font-extrabold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              Clean up all
            </button>
          </div>
          {saved.isLoading ? (
            <div className="mt-3 space-y-2">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
          ) : items.length === 0 ? (
            <p className="mt-4 py-6 text-center text-xs font-bold text-slate-400" data-testid="no-saved">
              No saved customers yet. They appear here after you approve an order.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {items.map((c) => (
                <li key={c.id} data-testid="saved-row" className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{c.customer_name}</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{c.phone}</p>
                      {c.address && <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{c.address}</p>}
                    </div>
                    <button
                      type="button" data-testid="remove-saved"
                      onClick={() => setRemoveTarget(c)}
                      className="h-9 shrink-0 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => run(() => deleteSavedCustomer(removeTarget.id), "Customer removed. They will fill the form again next time.", () => setRemoveTarget(null))}
        title="Remove this customer?"
        subtitle="They will fill the order form again next time"
        message={removeTarget ? removeTarget.customer_name : ""}
        confirmText="Remove"
        loadingText="Removing…"
        loading={busy}
      />
      <ConfirmModal
        isOpen={cleanOpen}
        onClose={() => setCleanOpen(false)}
        onConfirm={() => run(async () => { const r = await cleanUpSavedCustomers(); return r; }, "All saved customers removed.", () => setCleanOpen(false))}
        title="Clean up all saved customers?"
        subtitle="This cannot be undone"
        message={`${items.length} saved customer${items.length === 1 ? "" : "s"} will be removed.`}
        confirmText="Clean up"
        loadingText="Removing…"
        loading={busy}
      />
    </Layout>
  );
}
