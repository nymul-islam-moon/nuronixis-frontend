import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import { fetchStockRequests, deleteStockRequest } from "../../api";


function TimeAgo({ isoString }) {
  if (!isoString) return null;
  const dt = new Date(isoString);
  return <span title={dt.toLocaleString()}>{dt.toLocaleDateString()}</span>;
}


export default function PageStockRequests() {
  usePageOwnerAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStockRequests(filter);
      setRows(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete this stock request for "${row.product_name}"?`)) return;
    try {
      await deleteStockRequest(row.id);
      setMsg({ type: "success", text: "Deleted." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto pb-12 space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-2xl">
          <h1 className="text-2xl font-black">Stock Requests</h1>
          <p className="mt-2 text-sm text-slate-300">
            Customers who asked for out-of-stock products. When you change a product's availability to "In stock" or "Discontinued", everyone in its waiting list gets notified automatically.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setFilter("pending")}
            className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition-all ${
              filter === "pending"
                ? "bg-brand-500 text-white"
                : "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            }`}
          >
            Pending
          </button>
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition-all ${
              filter === "all"
                ? "bg-brand-500 text-white"
                : "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            }`}
          >
            All
          </button>
          <button
            onClick={load}
            className="ml-auto px-4 py-2 rounded-2xl text-xs font-extrabold bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Refresh
          </button>
        </div>

        {msg && (
          <div className={`px-4 py-3 rounded-2xl text-xs font-bold ${
            msg.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50"
              : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50"
          }`}>
            {msg.text}
          </div>
        )}

        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  {["Product", "Waiting", "First Asked", "Last Asked", "Status", ""].map((h) => (
                    <th key={h} className="px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {loading ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : error ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-xs text-rose-500">{error}</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-xs font-bold text-slate-400">
                    No {filter === "pending" ? "pending" : ""} stock requests.
                  </td></tr>
                ) : rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-6 py-4">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{row.product_name || "—"}</p>
                      {row.availability_state && (
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                          {row.availability_state.replace("_", " ")}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/20">
                        {row.waiting_count} customer{row.waiting_count === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <TimeAgo isoString={row.first_asked_at} />
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <TimeAgo isoString={row.last_asked_at} />
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                        row.status === "pending"
                          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50"
                          : "bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400"
                      }`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleDelete(row)}
                        className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 rounded-xl text-xs font-extrabold hover:bg-rose-100 dark:hover:bg-rose-900/50"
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
      </div>
    </Layout>
  );
}
