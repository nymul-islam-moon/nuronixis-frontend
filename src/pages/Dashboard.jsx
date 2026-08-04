import { useQueries } from "@tanstack/react-query";
import { fetchPages, serverTierApi, productPackApi, messagePackApi } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";
import Layout from "../components/Layout";

/* ── Section summary card — one card per domain, metrics inside ── */
function SectionCard({ title, iconBg, icon, metrics, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className={`flex items-center justify-center w-11 h-11 rounded-xl flex-shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-white/80">{title}</h3>
      </div>
      {/* Divider */}
      <div className="border-t border-gray-100 dark:border-gray-800 mb-4" />
      {/* Metrics row */}
      <div className="flex items-stretch divide-x divide-gray-100 dark:divide-gray-800">
        {metrics.map((m) => (
          <div key={m.label} className="flex-1 px-3 first:pl-0 last:pr-0 text-center">
            <p className="text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading
                ? <span className="inline-block w-8 h-6 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
                : m.value ?? 0}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-tight">{m.label}</p>
            {m.dot && (
              <span className={`mt-1.5 inline-block w-1.5 h-1.5 rounded-full ${m.dot}`} />
            )}
          </div>
        ))}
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
  const results = useQueries({
    queries: [
      { queryKey: ["pages"],                 queryFn: fetchPages },
      { queryKey: ["server-access-tiers"],   queryFn: () => serverTierApi.list({ offset: 0, limit: 100 }) },
      { queryKey: ["product-packs"],         queryFn: () => productPackApi.list({ offset: 0, limit: 100 }) },
      { queryKey: ["message-packs"],         queryFn: () => messagePackApi.list({ offset: 0, limit: 100 }) },
    ],
  });

  const [pagesQ, serverTiersQ, productPacksQ, messagePacksQ] = results;
  const loading = results.some((r) => r.isLoading);
  useAuthGuard(...results.map((r) => r.error));

  const allPages  = pagesQ.data?.items ?? [];
  const allServerTiers  = serverTiersQ.data?.items  ?? [];
  const allProductPacks = productPacksQ.data?.items ?? [];
  const allMessagePacks = messagePacksQ.data?.items ?? [];
  const pages     = allPages.slice(0, 6);

  const stats = {
    pagesTotal:    allPages.length,
    pagesActive:   allPages.filter((p) => p.is_active).length,
    pagesInactive: allPages.filter((p) => !p.is_active).length,
    serverTiersTotal:  allServerTiers.length,
    serverTiersActive: allServerTiers.filter((t) => t.is_active).length,
    productPacksTotal:  allProductPacks.length,
    productPacksActive: allProductPacks.filter((p) => p.is_active).length,
    messagePacksTotal:  allMessagePacks.length,
    messagePacksActive: allMessagePacks.filter((p) => p.is_active).length,
  };

  const anyError = results.find((r) => r.error && r.error.message !== "UNAUTHORIZED");
  const error = anyError ? "Failed to load data. Is the API running?" : "";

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

        {/* ── Section summary cards ── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          {/* Pages */}
          <SectionCard
            loading={loading}
            title="Pages"
            iconBg="bg-emerald-50 dark:bg-emerald-500/15"
            icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M8.50391 4.25C8.50391 3.83579 8.83969 3.5 9.25391 3.5H15.2777C15.4766 3.5 15.6674 3.57902 15.8081 3.71967L18.2807 6.19234C18.4214 6.333 18.5004 6.52376 18.5004 6.72268V16.75C18.5004 17.1642 18.1646 17.5 17.7504 17.5H16.248V17.4993H14.748V17.5H9.25391C8.83969 17.5 8.50391 17.1642 8.50391 16.75V4.25ZM14.748 19H9.25391C8.01126 19 7.00391 17.9926 7.00391 16.75V6.49854H6.24805C5.83383 6.49854 5.49805 6.83432 5.49805 7.24854V19.75C5.49805 20.1642 5.83383 20.5 6.24805 20.5H13.998C14.4123 20.5 14.748 20.1642 14.748 19.75L14.748 19ZM7.00391 4.99854V4.25C7.00391 3.00736 8.01127 2 9.25391 2H15.2777C15.8745 2 16.4468 2.23705 16.8687 2.659L19.3414 5.13168C19.7634 5.55364 20.0004 6.12594 20.0004 6.72268V16.75C20.0004 17.9926 18.9931 19 17.7504 19H16.248L16.248 19.75C16.248 20.9926 15.2407 22 13.998 22H6.24805C5.00541 22 3.99805 20.9926 3.99805 19.75V7.24854C3.99805 6.00589 5.00541 4.99854 6.24805 4.99854H7.00391Z"/></svg>}
            metrics={[
              { label: "Total",    value: stats?.pagesTotal,    dot: "bg-emerald-400" },
              { label: "Active",   value: stats?.pagesActive,   dot: "bg-teal-400" },
              { label: "Inactive", value: stats?.pagesInactive, dot: "bg-rose-400" },
            ]}
          />

          {/* Server Access Tiers (SKU 1) */}
          <SectionCard
            loading={loading}
            title="Server Access Tiers"
            iconBg="bg-orange-50 dark:bg-orange-500/15"
            icon={<svg className="text-orange-500 dark:text-orange-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M4 4h16v6H4V4zm0 10h16v6H4v-6zm3 3a1 1 0 100-2 1 1 0 000 2zm-1-10a1 1 0 112 0 1 1 0 01-2 0z"/></svg>}
            metrics={[
              { label: "Total",    value: stats?.serverTiersTotal,    dot: "bg-orange-400" },
              { label: "Active",   value: stats?.serverTiersActive,   dot: "bg-emerald-400" },
              { label: "Inactive", value: (stats?.serverTiersTotal ?? 0) - (stats?.serverTiersActive ?? 0), dot: "bg-gray-300" },
            ]}
          />

          {/* Product Packs (SKU 2) */}
          <SectionCard
            loading={loading}
            title="Product Packs"
            iconBg="bg-sky-50 dark:bg-sky-500/15"
            icon={<svg className="text-sky-500 dark:text-sky-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M12 2l9 4v6c0 5.55-3.84 10.74-9 12-5.16-1.26-9-6.45-9-12V6l9-4z"/></svg>}
            metrics={[
              { label: "Total",    value: stats?.productPacksTotal,  dot: "bg-sky-400" },
              { label: "Active",   value: stats?.productPacksActive, dot: "bg-emerald-400" },
              { label: "Inactive", value: (stats?.productPacksTotal ?? 0) - (stats?.productPacksActive ?? 0), dot: "bg-gray-300" },
            ]}
          />

          {/* Message Packs (SKU 3) */}
          <SectionCard
            loading={loading}
            title="Message Packs"
            iconBg="bg-violet-50 dark:bg-violet-500/15"
            icon={<svg className="text-violet-500 dark:text-violet-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm0 4l8 5 8-5V6l-8 5-8-5v2z"/></svg>}
            metrics={[
              { label: "Total",    value: stats?.messagePacksTotal,  dot: "bg-violet-400" },
              { label: "Active",   value: stats?.messagePacksActive, dot: "bg-emerald-400" },
              { label: "Inactive", value: (stats?.messagePacksTotal ?? 0) - (stats?.messagePacksActive ?? 0), dot: "bg-gray-300" },
            ]}
          />

        </div>

        {/* ── Tables ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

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
