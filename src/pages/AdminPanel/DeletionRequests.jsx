import Layout from "../../components/Layout";
import { ErrorAlert } from "../../components/Alert";
import DataTable from "../../components/DataTable";
import { useServerTable } from "../../hooks/useServerTable";
import { fetchList } from "../../api";

const dateText = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

// Admin → Scheduled deletions (read only): Pages whose owners asked to delete them, a page of them at a time.
// Each one is removed automatically when its time comes; nothing here needs a decision.
export default function DeletionRequests() {
  const table = useServerTable({
    name: "admin-deletion-requests",
    fetcher: (params, opts) => fetchList("/api/admin/deletion-requests", params, opts),
    defaults: { sort: "expires_at", order: "asc" },
  });

  return (
    <Layout>
      <div className="page-wrap-narrow">
        <div>
          <h1 className="page-title">Scheduled deletions</h1>
          <p className="page-sub">
            Pages whose owners asked to delete them. Each one is removed with all its data when its time comes.
          </p>
        </div>
        <ErrorAlert message={table.error && table.error.message} />

        <DataTable
          table={table} title="Scheduled" searchPlaceholder="Search page…" rowKey={(r) => r.id}
          toolbar={(
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400" data-testid="scheduled-count">
              {table.meta.scheduled ?? 0} scheduled
            </span>
          )}
          columns={[{ key: "request", header: "Page", render: (r) => (
            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800" data-testid="request-row">
              <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{r.page_name}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Requested {dateText(r.requested_at)} · removed on {dateText(r.delete_at)}
              </p>
            </div>
          ) }]}
          empty={{ title: "Nothing is scheduled." }}
        />
      </div>
    </Layout>
  );
}
