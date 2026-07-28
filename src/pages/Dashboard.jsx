import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCustomers, fetchPages, fetchActiveSubscriptions } from "../api";

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex items-center gap-5">
      <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">
          {value === null ? <span className="text-gray-300 text-base">loading…</span> : value}
        </p>
      </div>
    </div>
  );
}

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>Inactive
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

  function logout() {
    localStorage.removeItem("admin_token");
    navigate("/login", { replace: true });
  }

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
    <div className="min-h-screen bg-gray-50">

      {/* Top nav */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 2a8 8 0 100 16A8 8 0 0010 2zm1 11H9V9h2v4zm0-6H9V5h2v2z" />
            </svg>
          </div>
          <span className="text-lg font-bold text-gray-900">CueBee Admin</span>
        </div>
        <button
          onClick={logout}
          className="text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1.5 transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Logout
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">

        {/* Page title */}
        <div>
          <h2 className="text-xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-sm text-gray-500 mt-0.5">Overview of your CueBeeTest platform.</p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Customers"
            value={loading ? null : stats.customers}
            color="bg-blue-50"
            icon={
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
          />
          <StatCard
            label="Total Pages"
            value={loading ? null : stats.pages}
            color="bg-indigo-50"
            icon={
              <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            }
          />
          <StatCard
            label="Active Subscriptions"
            value={loading ? null : stats.activeSubs}
            color="bg-green-50"
            icon={
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            }
          />
          <StatCard
            label="LLM Active Pages"
            value={loading ? null : stats.llmActive}
            color="bg-purple-50"
            icon={
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />
        </div>

        {/* Tables row */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* Recent Customers */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">Recent Customers</h3>
              <span className="text-xs text-gray-400">Last 6</span>
            </div>
            {loading ? (
              <div className="px-6 py-8 text-center text-sm text-gray-400">Loading…</div>
            ) : customers.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-gray-400">No customers yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium">Name</th>
                    <th className="px-6 py-3 text-left font-medium">Email</th>
                    <th className="px-6 py-3 text-left font-medium">Status</th>
                    <th className="px-6 py-3 text-left font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-3 font-medium text-gray-900">{c.name}</td>
                      <td className="px-6 py-3 text-gray-500 truncate max-w-[140px]">{c.email}</td>
                      <td className="px-6 py-3"><Badge active={c.is_active} /></td>
                      <td className="px-6 py-3 text-gray-400">{fmtDate(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Recent Pages */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">Recent Pages</h3>
              <span className="text-xs text-gray-400">Last 6</span>
            </div>
            {loading ? (
              <div className="px-6 py-8 text-center text-sm text-gray-400">Loading…</div>
            ) : pages.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-gray-400">No pages yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium">Page</th>
                    <th className="px-6 py-3 text-left font-medium">Username</th>
                    <th className="px-6 py-3 text-left font-medium">Active</th>
                    <th className="px-6 py-3 text-left font-medium">LLM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pages.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-3 font-medium text-gray-900 truncate max-w-[130px]">{p.page_name}</td>
                      <td className="px-6 py-3 text-gray-500">{p.page_username}</td>
                      <td className="px-6 py-3"><Badge active={p.is_active} /></td>
                      <td className="px-6 py-3">
                        {p.llm_enabled ? (
                          <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">On</span>
                        ) : (
                          <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Off</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}
