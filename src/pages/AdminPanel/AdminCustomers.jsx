import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import {
  fetchAdminCustomers,
  deleteAdminCustomer,
  deleteAllCustomersForPage,
  eraseCustomerData,
  fetchPages,
} from "../../api";

export default function AdminCustomers() {
  const [selectedPage, setSelectedPage] = useState("all");
  const [confirm, setConfirm] = useState(null); // {kind: 'row'|'all'|'erase', id?, label, pageId?, psid?}
  const qc = useQueryClient();

  const { data: pagesData } = useQuery({
    queryKey: ["admin-pages"],
    queryFn: fetchPages,
  });
  // fetchPages() resolves { items, pagination }, not a bare array — unwrap
  // it here (matches Pages.jsx's own pattern) so pageOptions below never
  // spreads a non-iterable and crashes the whole page.
  const pages = pagesData?.items ?? [];

  const { data: rows = [], isLoading, isError, error } = useQuery({
    queryKey: ["admin-customers", selectedPage],
    queryFn: () => fetchAdminCustomers(selectedPage),
  });
  useAuthGuard(error);

  const deleteRow = useMutation({
    mutationFn: (id) => deleteAdminCustomer(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-customers"] }),
  });

  const clearAll = useMutation({
    mutationFn: (pageId) => deleteAllCustomersForPage(pageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-customers"] }),
  });

  const erase = useMutation({
    mutationFn: ({ pageId, psid }) => eraseCustomerData(pageId, psid),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-customers"] });
      setConfirm(null);
    },
  });

  const pageOptions = useMemo(() => {
    return [{ id: "all", page_name: "All Pages" }, ...pages];
  }, [pages]);

  const specificPageSelected = selectedPage !== "all";

  return (
    <Layout>
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Customers</h2>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {isLoading ? "…" : `${rows.length} row(s)`}
          </span>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-[240px]">
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Page</label>
              <select
                value={selectedPage}
                onChange={(e) => setSelectedPage(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              >
                {pageOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.page_name || p.id}</option>
                ))}
              </select>
            </div>
            {specificPageSelected && (
              <button
                onClick={() => setConfirm({ kind: "all", label: pageOptions.find((p) => p.id === selectedPage)?.page_name || selectedPage })}
                className="rounded-lg border border-red-500 bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
              >
                Clear all customer data
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-white/[0.02] dark:text-gray-400">
              <tr>
                <th className="px-4 py-3">Page</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">PSID</th>
                <th className="px-4 py-3">Last Updated</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {isError && (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-red-500">{String(error?.message || "Load failed")}</td></tr>
              )}
              {!isLoading && rows.length === 0 && !isError && (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-gray-500 dark:text-gray-400">No customers yet.</td></tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 last:border-b-0 dark:border-gray-800">
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.page_name || r.page_id.slice(0, 8)}</td>
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-white/90">{r.customer_name}</td>
                  <td className="px-4 py-3 font-mono text-gray-700 dark:text-gray-300">{r.contact_phone}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.address || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500 dark:text-gray-400">{r.psid}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{r.updated_at ? new Date(r.updated_at).toLocaleString() : "—"}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => { erase.reset(); setConfirm({ kind: "erase", label: r.customer_name, pageId: r.page_id, psid: r.psid }); }}
                      className="mr-2 rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
                      title="Delete everything stored about this customer (data deletion request)"
                    >
                      Erase all data
                    </button>
                    <button
                      onClick={() => setConfirm({ kind: "row", id: r.id, label: r.customer_name })}
                      className="rounded-md border border-red-500 px-3 py-1 text-xs font-medium text-red-500 hover:bg-red-500 hover:text-white"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              {confirm.kind === "erase" ? "Erase all data for this customer?" : confirm.kind === "row" ? "Delete this customer?" : "Clear all customer data?"}
            </h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {confirm.kind === "erase"
                ? <>This permanently deletes everything stored about <b>{confirm.label}</b> on this page: orders (reserved stock is released), saved address, conversation history, back-in-stock requests and logs. Use this for a data deletion request.</>
                : confirm.kind === "row"
                ? <>This will remove the saved address for <b>{confirm.label}</b>. Orders and message history are not affected.</>
                : <>This will remove every saved customer for <b>{confirm.label}</b>. Orders and message history are not affected.</>}
            </p>
            {confirm.kind === "erase" && erase.isError && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{erase.error.message}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConfirm(null)}
                disabled={erase.isPending}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (confirm.kind === "erase") { erase.mutate({ pageId: confirm.pageId, psid: confirm.psid }); return; }
                  if (confirm.kind === "row") deleteRow.mutate(confirm.id);
                  else clearAll.mutate(selectedPage);
                  setConfirm(null);
                }}
                disabled={erase.isPending}
                className="rounded-lg border border-red-500 bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60"
              >
                {confirm.kind === "erase" ? (erase.isPending ? "Erasing…" : "Erase all data") : confirm.kind === "row" ? "Delete" : "Clear all"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
