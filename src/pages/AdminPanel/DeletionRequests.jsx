import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { ErrorAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchDeletionRequests } from "../../api";
import { card } from "../../lib/uiClasses";

const dateText = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

// Admin → Deletion requests (read only): Pages whose owners asked to delete them. Each one is removed
// automatically when its time comes; nothing here needs a decision.
export default function DeletionRequests() {
  useAuthGuard();
  const list = useQuery({ queryKey: ["admin-deletion-requests"], queryFn: fetchDeletionRequests, refetchInterval: 60_000 });
  const items = list.data?.items || [];

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Scheduled deletions</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Pages whose owners asked to delete them. Each one is removed with all its data when its time comes.
          </p>
        </div>
        <ErrorAlert message={list.error && list.error.message} />

        <section className={`${card} p-4 sm:p-5`}>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">
            Scheduled <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400" data-testid="scheduled-count">{items.length}</span>
          </h2>
          {list.isLoading ? (
            <div className="mt-3 space-y-2">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
          ) : items.length === 0 ? (
            <p className="mt-4 py-6 text-center text-xs font-bold text-slate-400" data-testid="no-requests">Nothing is scheduled.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {items.map((r) => (
                <li key={r.id} className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800" data-testid="request-row">
                  <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{r.page_name}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Requested {dateText(r.requested_at)} · removed on {dateText(r.delete_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  );
}
