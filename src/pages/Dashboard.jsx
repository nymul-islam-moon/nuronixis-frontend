import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCustomers, fetchPages, fetchActiveSubscriptions } from "../api";
import Layout from "../components/Layout";

function StatCard({ label, value, icon, color, textColor }) {
  return (
    <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-bodydark2">{label}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {value === null ? (
              <span className="text-gray-300 dark:text-strokedark text-lg">…</span>
            ) : value}
          </p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <span className={textColor}>{icon}</span>
        </div>
      </div>
    </div>
  );
}

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500 dark:bg-green-400" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 dark:bg-strokedark dark:text-bodydark2">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inactive
    </span>
  );
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({ customers: null, pages: null, activeSubs: null, llmActive: null });
  const [customers, setCustomers] = useState([]);
  const [pages, setPages] = useState([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [cData, pData, sData] = await Promise.all([
          fetchCustomers(),
          fetchPages(),
          fetchActiveSubscriptions(),
        ]);
        const allPages = pData?.items || [];
        setStats({
          customers: cData?.total ?? 0,
          pages: pData?.total ?? 0,
          activeSubs: sData?.total ?? 0,
          llmActive: allPages.filter((p) => p.llm_enabled).length,
        });
        setCustomers((cData?.items || []).slice(0, 6));
        setPages(allPages.slice(0, 6));
      } catch (err) {
        if (err.message === "UNAUTHORIZED") {
          localStorage.removeItem("admin_token");
          navigate("/login", { replace: true });
        } else {
          setError("Failed to load data. Is the API running at localhost:8000?");
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [navigate]);

  return (
    <Layout>
      <div className="space-y-6">

        {/* Page heading */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-bodydark2">
            Overview of your CueBeeTest platform.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Customers"
            value={loading ? null : stats.customers}
            color="bg-blue-50 dark:bg-primary/10"
            textColor="text-blue-600 dark:text-primary"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
          />
          <StatCard
            label="Total Pages"
            value={loading ? null : stats.pages}
            color="bg-indigo-50 dark:bg-indigo-500/10"
            textColor="text-indigo-600 dark:text-indigo-400"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            }
          />
          <StatCard
            label="Active Subscriptions"
            value={loading ? null : stats.activeSubs}
            color="bg-green-50 dark:bg-green-500/10"
            textColor="text-green-600 dark:text-green-400"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            }
          />
          <StatCard
            label="LLM Active Pages"
            value={loading ? null : stats.llmActive}
            color="bg-purple-50 dark:bg-purple-500/10"
            textColor="text-purple-600 dark:text-purple-400"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* Recent Customers */}
          <div className="rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
            <div className="px-6 py-4 border-b border-stroke dark:border-strokedark flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Recent Customers</h3>
              <span className="text-xs text-gray-400 dark:text-bodydark2">Last 6</span>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-12 text-sm text-gray-400 dark:text-bodydark2">
                <svg className="animate-spin mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Loading…
              </div>
            ) : customers.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400 dark:text-bodydark2">No customers yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-sidebar text-xs text-gray-500 dark:text-bodydark2 uppercase tracking-wide">
                    <tr>
                      <th className="px-5 py-3 text-left font-medium">Name</th>
                      <th className="px-5 py-3 text-left font-medium">Email</th>
                      <th className="px-5 py-3 text-left font-medium">Status</th>
                      <th className="px-5 py-3 text-left font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stroke dark:divide-strokedark">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-sidebar-hover transition">
                        <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{c.name}</td>
                        <td className="px-5 py-3 text-gray-500 dark:text-bodydark2 truncate max-w-[140px]">{c.email}</td>
                        <td className="px-5 py-3"><Badge active={c.is_active} /></td>
                        <td className="px-5 py-3 text-gray-400 dark:text-bodydark2">{fmtDate(c.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Pages */}
          <div className="rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
            <div className="px-6 py-4 border-b border-stroke dark:border-strokedark flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Recent Pages</h3>
              <span className="text-xs text-gray-400 dark:text-bodydark2">Last 6</span>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-12 text-sm text-gray-400 dark:text-bodydark2">
                <svg className="animate-spin mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Loading…
              </div>
            ) : pages.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400 dark:text-bodydark2">No pages yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-sidebar text-xs text-gray-500 dark:text-bodydark2 uppercase tracking-wide">
                    <tr>
                      <th className="px-5 py-3 text-left font-medium">Page</th>
                      <th className="px-5 py-3 text-left font-medium">Username</th>
                      <th className="px-5 py-3 text-left font-medium">Active</th>
                      <th className="px-5 py-3 text-left font-medium">LLM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stroke dark:divide-strokedark">
                    {pages.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-sidebar-hover transition">
                        <td className="px-5 py-3 font-medium text-gray-900 dark:text-white truncate max-w-[130px]">{p.page_name}</td>
                        <td className="px-5 py-3 text-gray-500 dark:text-bodydark2">{p.page_username}</td>
                        <td className="px-5 py-3"><Badge active={p.is_active} /></td>
                        <td className="px-5 py-3">
                          {p.llm_enabled ? (
                            <span className="text-xs font-medium text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 px-2.5 py-1 rounded-full">On</span>
                          ) : (
                            <span className="text-xs font-medium text-gray-400 dark:text-bodydark2 bg-gray-100 dark:bg-strokedark px-2.5 py-1 rounded-full">Off</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </div>
    </Layout>
  );
}
