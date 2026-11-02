import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "../../components/Layout";
import { ConfirmModal } from "../../components/Modal";
import FlagCustomerModal from "../../components/FlagCustomerModal";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { fetchFlags, fetchFlagSuggestions, flagCustomer, unflagCustomer } from "../../api";

const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";

// Page panel → Flagged customers: people the bot no longer answers on this Page, and
// customers who are sending many pointless messages right now (a suggestion to flag).
export default function FlaggedCustomers() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const flags = useQuery({ queryKey: ["page-flags"], queryFn: fetchFlags, refetchInterval: 60_000 });
  const sugg = useQuery({ queryKey: ["page-flag-suggestions"], queryFn: fetchFlagSuggestions, refetchInterval: 30_000 });
  const [removeTarget, setRemoveTarget] = useState(null);
  const [flagTarget, setFlagTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  const refresh = () => { qc.invalidateQueries({ queryKey: ["page-flags"] }); qc.invalidateQueries({ queryKey: ["page-flag-suggestions"] }); };

  async function remove() {
    setRemoving(true); setError(null);
    try {
      await unflagCustomer(removeTarget.id);
      setNotice(removeTarget.source === "auto" ? "Row deleted. The bot will reply to this customer again." : "Flag removed. The bot will reply to this customer again.");
      setRemoveTarget(null); refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setRemoving(false);
    }
  }

  const all = flags.data?.items || [];
  const items = all.filter((f) => f.source !== "auto");        // flagged by hand, for a number of days
  const restricted = all.filter((f) => f.source === "auto");   // restricted automatically, until the owner deletes the row
  const restrictedLimit = flags.data?.restricted_limit ?? 20;
  const suggestions = sugg.data?.items || [];

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Flagged customers</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            The bot does not reply to these customers on this Page until their days end. Their messages stay in your Messenger
            inbox for you to answer. The same phone number on a new Facebook profile is blocked too. Data is erased when the days end.
          </p>
        </div>

        <SuccessAlert message={notice} />
        <ErrorAlert message={error || (flags.error && flags.error.message)} />

        {sugg.data?.ai_budget_used_up && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300" data-testid="budget-banner">
            Today's AI budget for this Page is used up, so the bot is answering in a simpler, cheaper way until tomorrow.
          </div>
        )}

        {suggestions.length > 0 && (
          <section className={`${card} p-4 sm:p-5`} data-testid="suggestions">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Consider flagging</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              These customers are sending many pointless messages right now. The bot already answers them slowly and briefly.
            </p>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {suggestions.map((s) => (
                <li key={s.psid} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">Customer …{s.customer_id_tail}</span>
                  <button
                    type="button" data-testid="flag-suggested"
                    onClick={() => setFlagTarget(s)}
                    className="h-9 rounded-xl border border-rose-200 px-3 text-xs font-extrabold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    Flag
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={`${card} p-4 sm:p-5`} data-testid="restricted">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">
            Restricted
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400" data-testid="restricted-count">
              {flags.data?.restricted_count ?? restricted.length} / {restrictedLimit}
            </span>
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            The bot stopped answering these customers after 5 pointless messages. They stay silent until you delete the row.
            Read their messages in your Messenger inbox: to block someone for good, ignore them in Messenger; if they are fine, delete the row
            and the bot answers them again. Please check this list every day.
          </p>
          {flags.data?.restricted_full && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300" data-testid="restricted-full">
              Restricted list is full ({restrictedLimit}/{restrictedLimit}), please review. No new customer is restricted until you delete a row.
            </p>
          )}
          {restricted.length === 0 ? (
            <p className="mt-4 py-4 text-center text-xs font-bold text-slate-400" data-testid="no-restricted">No restricted customers.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {restricted.map((f) => (
                <li key={f.id} data-testid="restricted-row" className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{f.customer_name || `Customer …${f.customer_id_tail}`}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Added {new Date(f.flagged_at).toLocaleDateString()} · {f.blocked_attempts} message{f.blocked_attempts === 1 ? "" : "s"} since
                    </p>
                  </div>
                  <button
                    type="button" data-testid="delete-restricted"
                    onClick={() => setRemoveTarget(f)}
                    className="h-9 shrink-0 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${card} p-4 sm:p-5`}>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">
            Flagged now <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">{items.length}</span>
          </h2>
          {flags.isLoading ? (
            <div className="mt-3 space-y-2">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
          ) : items.length === 0 ? (
            <p className="mt-4 py-6 text-center text-xs font-bold text-slate-400" data-testid="no-flags">
              No flagged customers. To flag someone, open their order in Orders and choose "Flag customer".
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {items.map((f) => (
                <li key={f.id} data-testid="flag-row" className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{f.customer_name || `Customer …${f.customer_id_tail}`}</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {f.phone ? `Phone ${f.phone} · ` : ""}{f.days_left} day{f.days_left === 1 ? "" : "s"} left
                        · {f.blocked_attempts} blocked message{f.blocked_attempts === 1 ? "" : "s"}
                      </p>
                      {f.address && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 break-words">{f.address}</p>}
                      {f.note && <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">“{f.note}”</p>}
                    </div>
                    <button
                      type="button" data-testid="unflag"
                      onClick={() => setRemoveTarget(f)}
                      className="h-9 shrink-0 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Unflag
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
        onConfirm={remove}
        title={removeTarget?.source === "auto" ? "Delete this row?" : "Remove this flag?"}
        subtitle="The bot will reply to this customer again"
        message={removeTarget ? (removeTarget.customer_name || `Customer …${removeTarget.customer_id_tail}`) : ""}
        confirmText={removeTarget?.source === "auto" ? "Delete" : "Remove flag"}
        loadingText="Removing…"
        tone="warning"
        loading={removing}
      />
      <FlagCustomerModal
        isOpen={!!flagTarget}
        customerName={flagTarget ? `Customer …${flagTarget.customer_id_tail}` : ""}
        onClose={() => setFlagTarget(null)}
        onConfirm={async ({ days, note }) => {
          await flagCustomer({ psid: flagTarget.psid, days, note });
          setNotice("Customer flagged. The bot will not reply to them.");
          refresh();
        }}
      />
    </Layout>
  );
}
