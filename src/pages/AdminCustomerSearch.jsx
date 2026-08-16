import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { searchAdminCustomers } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

const PAGE_SIZE = 50;

export default function AdminCustomerSearch() {
  useAuthGuard("admin");

  const [input, setInput] = useState("");
  const [applied, setApplied] = useState(null); // {q, offset, limit}

  const { data, isFetching, isError, error } = useQuery({
    queryKey: ["admin-customer-search", applied],
    queryFn: () => searchAdminCustomers(applied.q, applied.offset, applied.limit),
    enabled: !!applied?.q,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const offset = applied?.offset ?? 0;

  function submit(e) {
    e?.preventDefault?.();
    const q = input.trim();
    if (!q) return;
    setApplied({ q, offset: 0, limit: PAGE_SIZE });
  }

  return (
    <Layout>
      <div className="mx-auto max-w-[1200px] space-y-5">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Customers (all pages)</h2>

        <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Search PSID / name / phone / address</label>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
                     placeholder="e.g. 017…, Rahim, dhaka…"
                     className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
            </div>
            <button type="submit"
                    className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Search
            </button>
          </div>
        </form>

        {applied && (
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {isFetching ? "Searching…" : `${total} match(es) for "${applied.q}"`}
              </span>
              {total > PAGE_SIZE && (
                <div className="flex items-center gap-2">
                  <button disabled={offset === 0 || isFetching}
                          onClick={() => setApplied({ ...applied, offset: Math.max(0, offset - PAGE_SIZE) })}
                          className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">← Newer</button>
                  <span className="text-xs text-gray-500">{offset + 1}–{Math.min(offset + PAGE_SIZE, total)}</span>
                  <button disabled={offset + PAGE_SIZE >= total || isFetching}
                          onClick={() => setApplied({ ...applied, offset: offset + PAGE_SIZE })}
                          className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">Older →</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Address</th>
                    <th className="px-4 py-3">Page</th>
                    <th className="px-4 py-3">PSID</th>
                    <th className="px-4 py-3">Trust</th>
                    <th className="px-4 py-3">Bot</th>
                  </tr>
                </thead>
                <tbody>
                  {isError ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-red-500">{error?.message || "Search failed."}</td></tr>
                  ) : items.length === 0 && !isFetching ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No matching customers.</td></tr>
                  ) : items.map((c) => (
                    <tr key={c.id} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                      <td className="px-4 py-3 text-gray-800 dark:text-white/90">{c.name || <span className="text-gray-400">—</span>}</td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{c.phone || <span className="text-gray-400">—</span>}</td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300 max-w-[200px] truncate" title={c.address || ""}>{c.address || <span className="text-gray-400">—</span>}</td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{c.page_display}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500 dark:text-gray-400">{c.psid}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          c.trust_score < 0 ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300" :
                                              "bg-gray-50 text-gray-700 dark:bg-gray-500/10 dark:text-gray-300"
                        }`}>{c.trust_score}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          c.bot_enabled ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300" :
                                          "bg-gray-50 text-gray-500 dark:bg-gray-500/10 dark:text-gray-400"
                        }`}>{c.bot_enabled ? "on" : "off"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
