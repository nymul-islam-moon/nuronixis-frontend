import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { fetchPage } from "../../api";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function MetaBadge({ connected }) {
  return connected ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
      Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
      Pending
    </span>
  );
}

function StatBox({ label, value, loading }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">
        {loading ? <span className="inline-block w-12 h-6 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" /> : value ?? 0}
      </p>
    </div>
  );
}

export default function PageDetails() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [metaFormData, setMetaFormData] = useState({ meta_page_access_token: "", meta_app_id: "", meta_app_secret: "" });

  const { data: pageData, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin_page", pageId],
    queryFn: () => fetchPage(pageId),
  });

  const page = pageData || {};
  const subscriptionState = page.subscription?.state || subscriptionState;
  const serverPaidUntil = page.subscription?.server_paid_until || page.server_paid_until;

  const canEnableLLM = page.is_meta_connected && subscriptionState === "active";

  const handleConnectMetaClick = () => {
    setIsMetaModalOpen(true);
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl pb-12">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <button
              onClick={() => navigate("/admin/pages")}
              className="text-sm text-brand-600 hover:text-brand-500 font-semibold mb-2"
            >
              ← Back to Pages
            </button>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {isLoading ? "Loading..." : page.page_name || "Unnamed Page"}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">@{page.page_username}</p>
          </div>
        </div>

        {isError ? (
          <div className="rounded-3xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-500/10 p-6 text-red-700 dark:text-red-400">
            Failed to load page details. Please try again.
          </div>
        ) : isLoading ? (
          <div className="text-center py-12 text-slate-600 dark:text-slate-400">Loading page details...</div>
        ) : (
          <div className="space-y-8">
            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatBox label="Products" value={page.products_count} loading={isLoading} />
              <StatBox label="Live Products" value={page.live_products_count} loading={isLoading} />
              <StatBox label="Total Orders" value={page.orders_total} loading={isLoading} />
              <StatBox label="Created" value={fmtDate(page.created_at)} loading={isLoading} />
            </div>

            {/* Meta Connection Section */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-black text-slate-900 dark:text-white">Meta Connection</h2>
                <button
                  onClick={handleConnectMetaClick}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl transition-all"
                >
                  {page.is_meta_connected ? "Edit" : "Connect"}
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Connection Status:</span>
                  <MetaBadge connected={page.is_meta_connected} />
                </div>
                {page.is_meta_connected && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">Meta Page ID:</span>
                      <span className="text-sm font-mono text-slate-900 dark:text-white">{page.meta_page_id || "—"}</span>
                    </div>
                    {page.page_url && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Page URL:</span>
                        <a
                          href={page.page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-brand-600 hover:text-brand-500 underline break-all"
                        >
                          {page.page_url.replace(/^https?:\/\//, "")}
                        </a>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Subscription & LLM Section */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <h2 className="text-lg font-black text-slate-900 dark:text-white mb-6">Subscription & LLM</h2>

              <div className="space-y-4">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Subscription State:</span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      subscriptionState === "active"
                        ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                        : subscriptionState === "grace"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300"
                    }`}>
                      {subscriptionState || "Inactive"}
                    </span>
                  </div>
                  {page.server_paid_until && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600 dark:text-slate-400">Expires:</span>
                      <span className="text-xs font-mono text-slate-900 dark:text-white">{fmtDate(page.server_paid_until)}</span>
                    </div>
                  )}
                </div>

                <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">LLM Status:</span>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {!page.is_meta_connected && "Meta not connected"}
                        {page.is_meta_connected && subscriptionState !== "active" && "Subscription not active"}
                        {canEnableLLM && page.llm_enabled && "LLM is enabled"}
                        {canEnableLLM && !page.llm_enabled && "LLM is disabled"}
                      </p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      canEnableLLM && page.llm_enabled
                        ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300"
                    }`}>
                      {canEnableLLM && page.llm_enabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                </div>

                {!canEnableLLM && (
                  <div className="rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-800 p-4">
                    <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 mb-2">LLM Requirements Not Met</p>
                    <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
                      <li className={page.is_meta_connected ? "line-through opacity-50" : ""}>✓ Meta must be connected</li>
                      <li className={subscriptionState === "active" ? "line-through opacity-50" : ""}>✓ Subscription must be active</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Order Stats */}
            {page.orders_by_status && (
              <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
                <h2 className="text-lg font-black text-slate-900 dark:text-white mb-6">Order Breakdown</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {Object.entries(page.orders_by_status).map(([status, count]) => (
                    <div key={status} className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4 text-center">
                      <p className="text-2xl font-bold text-slate-900 dark:text-white">{count}</p>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase mt-1 capitalize">{status}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Connect Meta Modal */}
      {isMetaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {page.is_meta_connected ? "Edit Meta Credentials" : "Connect Meta"}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{page.page_name}</p>
              </div>
              <button
                onClick={() => setIsMetaModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Meta Page Access Token</label>
                <input
                  type="password"
                  value={metaFormData.meta_page_access_token}
                  onChange={(e) => setMetaFormData({ ...metaFormData, meta_page_access_token: e.target.value })}
                  placeholder="Paste your Meta access token"
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Meta App ID</label>
                <input
                  type="text"
                  value={metaFormData.meta_app_id}
                  onChange={(e) => setMetaFormData({ ...metaFormData, meta_app_id: e.target.value })}
                  placeholder="Your Meta App ID"
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Meta App Secret</label>
                <input
                  type="password"
                  value={metaFormData.meta_app_secret}
                  onChange={(e) => setMetaFormData({ ...metaFormData, meta_app_secret: e.target.value })}
                  placeholder="••••••••"
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsMetaModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  // TODO: implement the connection logic
                  setIsMetaModalOpen(false);
                }}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
              >
                {page.is_meta_connected ? "Update" : "Connect"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
