import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { deleteTesterData, fetchTesterPages, setTesterOrdersAllowed } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { ConfirmModal } from "../../../components/Modal";
import { ErrorAlert } from "../../../components/Alert";
import RunsCard from "./RunsCard";
import { Card, btnGhost, inputCls } from "./ui";

// Admin → Test Lab. Tests themselves run through an access token; this screen only holds the
// few switches that need an admin: pick a page, allow test orders, delete test data, load test.

export default function TesterTab() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(null);
  const [err, setErr] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState(null);
  const [ordersAllowed, setOrdersAllowed] = useState(false);
  const [ordersBusy, setOrdersBusy] = useState(false);

  const pages = useQuery({
    queryKey: ["tester_pages", search],
    queryFn: () => fetchTesterPages(search),
    enabled: !page,
  });
  useAuthGuard(pages.error);

  async function runDelete() {
    setDeleting(true);
    try {
      const res = await deleteTesterData();
      setDeleteMsg(`Deleted ${res.sessions_deleted} test conversation${res.sessions_deleted === 1 ? "" : "s"}.`);
    } catch (e) {
      setDeleteMsg(e.message);
    } finally {
      setConfirmDelete(false);
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card
        title="Test page"
        subtitle="Test conversations and orders are deleted after 24 hours. Nothing is sent to Meta and no real customer is touched."
        action={<button className={btnGhost} onClick={() => { setDeleteMsg(null); setConfirmDelete(true); }}>Delete all test data</button>}
      >
        {deleteMsg && <p className="mb-3 text-xs font-bold text-slate-600 dark:text-slate-300">{deleteMsg}</p>}

        {!page ? (
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Choose a page</p>
            <input className={`${inputCls} w-full`} placeholder="Search by page name" value={search} onChange={(e) => setSearch(e.target.value)} />
            {pages.isLoading ? (
              <p className="text-xs text-slate-400">Loading…</p>
            ) : (pages.data?.items || []).length === 0 ? (
              <p className="text-xs text-slate-400">No pages found.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800">
                {pages.data.items.map((p) => (
                  <li key={p.id}>
                    <button className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => { setPage(p); setOrdersAllowed(!!p.orders_allowed); setErr(null); }}>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{p.name}</span>
                      <span className="text-xs text-slate-500">{p.live_products} live products</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                <span className="font-black">{page.name}</span> <span className="text-xs text-slate-500">({page.live_products} live products)</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                  <input
                    data-testid="tester-orders-allowed"
                    type="checkbox"
                    checked={ordersAllowed}
                    disabled={ordersBusy}
                    onChange={async (e) => {
                      const next = e.target.checked;
                      setOrdersBusy(true);
                      setErr(null);
                      try {
                        const res = await setTesterOrdersAllowed(page.id, next);
                        setOrdersAllowed(!!res.orders_allowed);
                      } catch (ex) {
                        setErr(ex.message);
                      } finally {
                        setOrdersBusy(false);
                      }
                    }}
                  />
                  Allow test orders on this page
                </label>
                <button className={btnGhost} onClick={() => setPage(null)}>Change page</button>
              </div>
            </div>
            <ErrorAlert message={err} />
          </div>
        )}
      </Card>

      {page && <RunsCard page={page} />}

      <ConfirmModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={runDelete}
        title="Delete all test data?"
        subtitle="Removes every test conversation and test order now. Real customers are not affected."
        message="All test data on every page"
        confirmText="Delete"
        loadingText="Deleting…"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
