import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { managerRequests } from "../../api";
import { card, Badge, KIND_LABEL, dateTime, requestSummary } from "./ui";

// Manager → My requests: what was sent for approval, and the answer.
export default function ManagerRequestsList() {
  const q = useQuery({ queryKey: ["manager-requests"], queryFn: managerRequests, refetchInterval: 60_000 });
  useAuthGuard(q.error);
  const items = q.data || [];
  const highlight = useSearchParams()[0].get("highlight");     // opened from a notification
  useEffect(() => {
    if (highlight) document.querySelector(`[data-request-id="${highlight}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlight, items.length]);
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">My Requests</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Subscriptions, top-ups and Page deletions wait here until they are approved.</p>
        </div>
        <div className={`${card} p-4 sm:p-6`}>
          {q.isLoading ? <div className="py-10 text-center text-sm text-slate-400">Loading…</div>
            : q.isError ? <ErrorAlert message={q.error.message} />
            : items.length === 0 ? <div className="py-10 text-center text-sm text-slate-400" data-testid="no-requests">You have not sent any request yet.</div>
            : (
              <ul className="space-y-3">
                {items.map((r) => (
                  <li key={r.id} data-request-id={r.id} className={`rounded-xl border p-3.5 ${r.id === highlight ? "border-brand-500 ring-2 ring-brand-500/30" : "border-slate-200/80 dark:border-slate-800"}`} data-testid="request-row">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">{KIND_LABEL[r.kind] || r.kind} · {r.page_name}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{requestSummary(r)}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">Sent {dateTime(r.created_at)}{r.decided_at ? ` · decided ${dateTime(r.decided_at)}` : ""}</p>
                        {r.status === "rejected" && r.note && <p className="mt-1 text-xs italic text-slate-500">“{r.note}”</p>}
                      </div>
                      <Badge value={r.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>
    </Layout>
  );
}
