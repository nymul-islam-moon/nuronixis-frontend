import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCustomers, fetchPages, fetchAllSubscriptions, fetchPlans } from "../api";
import Layout from "../components/Layout";

/* ── Native TailAdmin stat card ── */
function StatCard({ label, value, iconBg, icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${iconBg}`}>
        {icon}
      </div>
      <div className="flex items-end justify-between mt-5">
        <div>
          <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
          <h4 className="mt-2 text-2xl font-bold text-gray-800 dark:text-white/90">
            {value === null
              ? <span className="text-gray-300 dark:text-gray-600 text-lg animate-pulse">—</span>
              : value}
          </h4>
        </div>
      </div>
    </div>
  );
}

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inactive
    </span>
  );
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/* ── Loading skeleton row ── */
function SkeletonRows({ cols, rows = 4 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i}>
      {Array.from({ length: cols }).map((__, j) => (
        <td key={j} className="px-5 py-3">
          <div className="h-4 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [pages, setPages] = useState([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [cData, pData, sData, plData] = await Promise.all([
          fetchCustomers(),
          fetchPages(),
          fetchAllSubscriptions(),
          fetchPlans(),
        ]);
        const allCustomers = cData?.items || [];
        const allPages = pData?.items || [];
        const allSubs = sData?.items || [];
        const allPlans = plData?.items || [];

        setStats({
          customersTotal:    allCustomers.length,
          customersActive:   allCustomers.filter((c) => c.is_active).length,
          customersInactive: allCustomers.filter((c) => !c.is_active).length,

          pagesTotal:    allPages.length,
          pagesActive:   allPages.filter((p) => p.is_active).length,
          pagesInactive: allPages.filter((p) => !p.is_active).length,

          plansTotal:    allPlans.length,
          plansActive:   allPlans.filter((p) => p.is_active).length,
          plansInactive: allPlans.filter((p) => !p.is_active).length,

          subsTotal:   allSubs.length,
          subsActive:  allSubs.filter((s) => s.status === "active").length,
          subsOther:   allSubs.filter((s) => s.status !== "active").length,
        });
        setCustomers(allCustomers.slice(0, 6));
        setPages(allPages.slice(0, 6));
      } catch (err) {
        if (err.message === "UNAUTHORIZED") {
          localStorage.removeItem("admin_token");
          navigate("/login", { replace: true });
        } else {
          setError("Failed to load data. Is the API running?");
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
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Overview of your CueBeeTest platform.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-400">
            {error}
          </div>
        )}

        {/* ── Stat groups ── */}
        <div className="space-y-6">

          {/* Customers */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Customers</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Total Customers"
                value={loading ? null : stats?.customersTotal}
                iconBg="bg-brand-50 dark:bg-brand-500/15"
                icon={<svg className="text-brand-500 dark:text-brand-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M8.80443 5.60156C7.59109 5.60156 6.60749 6.58517 6.60749 7.79851C6.60749 9.01185 7.59109 9.99545 8.80443 9.99545C10.0178 9.99545 11.0014 9.01185 11.0014 7.79851C11.0014 6.58517 10.0178 5.60156 8.80443 5.60156ZM5.10749 7.79851C5.10749 5.75674 6.76267 4.10156 8.80443 4.10156C10.8462 4.10156 12.5014 5.75674 12.5014 7.79851C12.5014 9.84027 10.8462 11.4955 8.80443 11.4955C6.76267 11.4955 5.10749 9.84027 5.10749 7.79851ZM4.86252 15.3208C4.08769 16.0881 3.70377 17.0608 3.51705 17.8611C3.48384 18.0034 3.5211 18.1175 3.60712 18.2112C3.70161 18.3141 3.86659 18.3987 4.07591 18.3987H13.4249C13.6343 18.3987 13.7992 18.3141 13.8937 18.2112C13.9797 18.1175 14.017 18.0034 13.9838 17.8611C13.7971 17.0608 13.4132 16.0881 12.6383 15.3208C11.8821 14.572 10.6899 13.955 8.75042 13.955C6.81096 13.955 5.61877 14.572 4.86252 15.3208ZM3.8071 14.2549C4.87163 13.2009 6.45602 12.455 8.75042 12.455C11.0448 12.455 12.6292 13.2009 13.6937 14.2549C14.7397 15.2906 15.2207 16.5607 15.4446 17.5202C15.7658 18.8971 14.6071 19.8987 13.4249 19.8987H4.07591C2.89369 19.8987 1.73504 18.8971 2.05628 17.5202C2.28015 16.5607 2.76117 15.2906 3.8071 14.2549ZM15.3042 11.4955C14.4702 11.4955 13.7006 11.2193 13.0821 10.7533C13.3742 10.3314 13.6054 9.86419 13.7632 9.36432C14.1597 9.75463 14.7039 9.99545 15.3042 9.99545C16.5176 9.99545 17.5012 9.01185 17.5012 7.79851C17.5012 6.58517 16.5176 5.60156 15.3042 5.60156C14.7039 5.60156 14.1597 5.84239 13.7632 6.23271C13.6054 5.73284 13.3741 5.26561 13.082 4.84371C13.7006 4.37777 14.4702 4.10156 15.3042 4.10156C17.346 4.10156 19.0012 5.75674 19.0012 7.79851C19.0012 9.84027 17.346 11.4955 15.3042 11.4955ZM19.9248 19.8987H16.3901C16.7014 19.4736 16.9159 18.969 16.9827 18.3987H19.9248C20.1341 18.3987 20.2991 18.3141 20.3936 18.2112C20.4796 18.1175 20.5169 18.0034 20.4837 17.861C20.2969 17.0607 19.913 16.088 19.1382 15.3208C18.4047 14.5945 17.261 13.9921 15.4231 13.9566C15.2232 13.6945 14.9995 13.437 14.7491 13.1891C14.5144 12.9566 14.262 12.7384 13.9916 12.5362C14.3853 12.4831 14.8044 12.4549 15.2503 12.4549C17.5447 12.4549 19.1291 13.2008 20.1936 14.2549C21.2395 15.2906 21.7206 16.5607 21.9444 17.5202C22.2657 18.8971 21.107 19.8987 19.9248 19.8987Z"/></svg>}
              />
              <StatCard
                label="Active Customers"
                value={loading ? null : stats?.customersActive}
                iconBg="bg-emerald-50 dark:bg-emerald-500/15"
                icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" /></svg>}
              />
              <StatCard
                label="Inactive Customers"
                value={loading ? null : stats?.customersInactive}
                iconBg="bg-rose-50 dark:bg-rose-500/15"
                icon={<svg className="text-rose-500 dark:text-rose-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.374 21c-2.331 0-4.512-.645-6.374-1.766Z" /></svg>}
              />
            </div>
          </div>

          {/* Pages */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Pages</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Total Pages"
                value={loading ? null : stats?.pagesTotal}
                iconBg="bg-emerald-50 dark:bg-emerald-500/15"
                icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M8.50391 4.25C8.50391 3.83579 8.83969 3.5 9.25391 3.5H15.2777C15.4766 3.5 15.6674 3.57902 15.8081 3.71967L18.2807 6.19234C18.4214 6.333 18.5004 6.52376 18.5004 6.72268V16.75C18.5004 17.1642 18.1646 17.5 17.7504 17.5H16.248V17.4993H14.748V17.5H9.25391C8.83969 17.5 8.50391 17.1642 8.50391 16.75V4.25ZM14.748 19H9.25391C8.01126 19 7.00391 17.9926 7.00391 16.75V6.49854H6.24805C5.83383 6.49854 5.49805 6.83432 5.49805 7.24854V19.75C5.49805 20.1642 5.83383 20.5 6.24805 20.5H13.998C14.4123 20.5 14.748 20.1642 14.748 19.75L14.748 19ZM7.00391 4.99854V4.25C7.00391 3.00736 8.01127 2 9.25391 2H15.2777C15.8745 2 16.4468 2.23705 16.8687 2.659L19.3414 5.13168C19.7634 5.55364 20.0004 6.12594 20.0004 6.72268V16.75C20.0004 17.9926 18.9931 19 17.7504 19H16.248L16.248 19.75C16.248 20.9926 15.2407 22 13.998 22H6.24805C5.00541 22 3.99805 20.9926 3.99805 19.75V7.24854C3.99805 6.00589 5.00541 4.99854 6.24805 4.99854H7.00391Z"/></svg>}
              />
              <StatCard
                label="Active Pages"
                value={loading ? null : stats?.pagesActive}
                iconBg="bg-teal-50 dark:bg-teal-500/15"
                icon={<svg className="text-teal-500 dark:text-teal-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>}
              />
              <StatCard
                label="Inactive Pages"
                value={loading ? null : stats?.pagesInactive}
                iconBg="bg-rose-50 dark:bg-rose-500/15"
                icon={<svg className="text-rose-500 dark:text-rose-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>}
              />
            </div>
          </div>

          {/* Plans */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Plans</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Total Plans"
                value={loading ? null : stats?.plansTotal}
                iconBg="bg-orange-50 dark:bg-orange-500/15"
                icon={<svg className="text-orange-500 dark:text-orange-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M3.25 5.5C3.25 4.25736 4.25736 3.25 5.5 3.25H18.5C19.7426 3.25 20.75 4.25736 20.75 5.5V18.5C20.75 19.7426 19.7426 20.75 18.5 20.75H5.5C4.25736 20.75 3.25 19.7426 3.25 18.5V5.5ZM5.5 4.75C5.08579 4.75 4.75 5.08579 4.75 5.5V8.58325L19.25 8.58325V5.5C19.25 5.08579 18.9142 4.75 18.5 4.75H5.5ZM19.25 10.0833H15.416V13.9165H19.25V10.0833ZM13.916 10.0833L10.083 10.0833V13.9165L13.916 13.9165V10.0833ZM8.58301 10.0833H4.75V13.9165H8.58301V10.0833ZM4.75 18.5V15.4165H8.58301V19.25H5.5C5.08579 19.25 4.75 18.9142 4.75 18.5ZM10.083 19.25V15.4165L13.916 15.4165V19.25H10.083ZM15.416 19.25V15.4165H19.25V18.5C19.25 18.9142 18.9142 19.25 18.5 19.25H15.416Z"/></svg>}
              />
              <StatCard
                label="Active Plans"
                value={loading ? null : stats?.plansActive}
                iconBg="bg-emerald-50 dark:bg-emerald-500/15"
                icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>}
              />
              <StatCard
                label="Inactive Plans"
                value={loading ? null : stats?.plansInactive}
                iconBg="bg-gray-100 dark:bg-gray-700/40"
                icon={<svg className="text-gray-400 dark:text-gray-500 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636" /></svg>}
              />
            </div>
          </div>

          {/* Subscriptions */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Subscriptions</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Total Subscriptions"
                value={loading ? null : stats?.subsTotal}
                iconBg="bg-violet-50 dark:bg-violet-500/15"
                icon={<svg className="text-violet-500 dark:text-violet-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2ZM16.7744 9.63269C17.0595 9.32586 17.0595 8.83159 16.7744 8.52475C16.4894 8.21792 16.0257 8.21792 15.7407 8.52475L10.7177 13.9517L8.25931 11.2949C7.97427 10.9881 7.51057 10.9881 7.22553 11.2949C6.94049 11.6017 6.94049 12.096 7.22553 12.4028L10.2011 15.4752C10.3381 15.6232 10.5232 15.7057 10.7177 15.7057C10.9123 15.7057 11.0974 15.6232 11.2344 15.4752L16.7744 9.63269Z"/></svg>}
              />
              <StatCard
                label="Active Subscriptions"
                value={loading ? null : stats?.subsActive}
                iconBg="bg-emerald-50 dark:bg-emerald-500/15"
                icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>}
              />
              <StatCard
                label="Expired / Other"
                value={loading ? null : stats?.subsOther}
                iconBg="bg-amber-50 dark:bg-amber-500/15"
                icon={<svg className="text-amber-500 dark:text-amber-400 w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>}
              />
            </div>
          </div>

        </div>

        {/* ── Tables ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* Recent Customers */}
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Recent Customers</h3>
              <span className="text-xs text-gray-400 dark:text-gray-500">Last 6</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900/50 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">Name</th>
                    <th className="px-5 py-3 text-left font-medium">Email</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                    <th className="px-5 py-3 text-left font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {loading
                    ? <SkeletonRows cols={4} />
                    : customers.length === 0
                      ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400 dark:text-gray-500">
                            No customers yet.
                          </td>
                        </tr>
                      )
                      : customers.map((c) => (
                        <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="px-5 py-3 font-medium text-gray-800 dark:text-white/90">{c.name}</td>
                          <td className="px-5 py-3 text-gray-500 dark:text-gray-400 truncate max-w-[140px]">{c.email}</td>
                          <td className="px-5 py-3"><Badge active={c.is_active} /></td>
                          <td className="px-5 py-3 text-gray-400 dark:text-gray-500">{fmtDate(c.created_at)}</td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Pages */}
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Recent Pages</h3>
              <span className="text-xs text-gray-400 dark:text-gray-500">Last 6</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900/50 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">Page</th>
                    <th className="px-5 py-3 text-left font-medium">Username</th>
                    <th className="px-5 py-3 text-left font-medium">Active</th>
                    <th className="px-5 py-3 text-left font-medium">LLM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {loading
                    ? <SkeletonRows cols={4} />
                    : pages.length === 0
                      ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400 dark:text-gray-500">
                            No pages yet.
                          </td>
                        </tr>
                      )
                      : pages.map((p) => (
                        <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="px-5 py-3 font-medium text-gray-800 dark:text-white/90 truncate max-w-[130px]">{p.page_name}</td>
                          <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{p.page_username}</td>
                          <td className="px-5 py-3"><Badge active={p.is_active} /></td>
                          <td className="px-5 py-3">
                            {p.llm_enabled
                              ? <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">On</span>
                              : <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">Off</span>
                            }
                          </td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}
