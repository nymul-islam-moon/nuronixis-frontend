import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { useWaitingAlerts } from "../../hooks/useWaitingAlerts";
import { finishHandoff, pageMe } from "../../api";

const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";

const REASONS = {
  bad_pairs: "The conversation was not going well",
  contact_page: "Needs the page to handle it (no contact number is set)",
  complaint: "Complaint (no contact number is set)",
  identity_probe: "Asked who they are talking to",
};

export function waitText(minutes) {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return `${h} h ${minutes % 60} min`;
}

// Page panel → Waiting for you: customers the conversation was handed over for. Reply opens the Facebook
// inbox; Done lets the bot answer that customer again. A wait also ends by itself after 24 hours.
export default function WaitingCustomers() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const { items, isLoading, error } = useWaitingAlerts();
  const me = useQuery({ queryKey: ["page-me-inbox"], queryFn: pageMe, staleTime: 5 * 60_000 });
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);
  const [err, setErr] = useState(null);
  const [allowed, setAllowed] = useState(typeof Notification !== "undefined" ? Notification.permission : "denied");

  const inbox = me.data?.meta_page_id
    ? `https://business.facebook.com/latest/inbox/all?asset_id=${encodeURIComponent(me.data.meta_page_id)}`
    : "https://business.facebook.com/latest/inbox/all";

  async function done(item) {
    setBusy(item.id); setErr(null);
    try {
      await finishHandoff(item.id);
      setNotice("Done. The bot will answer this customer again.");
      qc.invalidateQueries({ queryKey: ["page-handoffs"] });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function enableNotifications() {
    try { setAllowed(await Notification.requestPermission()); } catch { /* ignore */ }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Waiting for you</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              The customers below were told an expert will reply. Reply in your Facebook inbox, then press Done.
              You can reply only within 24 hours of the customer's last message. This list refreshes by itself.
            </p>
          </div>
          {allowed === "default" && (
            <button type="button" onClick={enableNotifications} data-testid="enable-notifications"
              className="h-9 shrink-0 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Turn on notifications
            </button>
          )}
        </div>

        <SuccessAlert message={notice} />
        <ErrorAlert message={err || (error && error.message)} />

        <section className={`${card} p-4 sm:p-5`}>
          {isLoading ? (
            <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs font-bold text-slate-400" data-testid="no-waiting">No customer is waiting for you.</p>
          ) : (
            <ul className="space-y-3">
              {items.map((c) => (
                <li key={c.id} data-testid="waiting-row" className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">Customer …{c.customer_id_tail}</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {REASONS[c.reason] || "Needs a person"} · waiting {waitText(c.waiting_minutes)} · {waitText(c.minutes_left)} left to reply
                      </p>
                      {c.last_message && (
                        <p className="mt-2 break-words rounded-lg bg-slate-50 p-2 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">“{c.last_message}”</p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <a href={inbox} target="_blank" rel="noopener noreferrer" data-testid="reply"
                        className="inline-flex h-9 items-center rounded-xl bg-blue-600 px-3.5 text-xs font-extrabold text-white hover:bg-blue-700">
                        Reply
                      </a>
                      <button type="button" disabled={busy === c.id} onClick={() => done(c)} data-testid="done"
                        className="h-9 rounded-xl border border-slate-200 px-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                        Done
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  );
}
