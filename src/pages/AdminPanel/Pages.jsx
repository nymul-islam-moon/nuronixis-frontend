import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import KebabMenu from "../../components/KebabMenu";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import {
  fetchPage,
  fetchPages,
  registerPage,
  connectPageMeta,
  deletePage,
  fetchPageTokenInfo,
  bulkPageAction,
  adminResetPagePassword,
  fetchWebhookHealth,
  toggleConversationLog,
} from "../../api";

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

export default function Pages() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
  const [isAssignSubModalOpen, setIsAssignSubModalOpen] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedPageDetails, setSelectedPageDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [bulkSelectedIds, setBulkSelectedIds] = useState(new Set());
  const [bulkAction, setBulkAction] = useState("");
  const [bulkActionInProgress, setBulkActionInProgress] = useState(false);
  const [bulkActionResult, setBulkActionResult] = useState(null);
  const [registerFormData, setRegisterFormData] = useState({ page_username: "", page_password: "" });
  const [metaFormData, setMetaFormData] = useState({ meta_page_access_token: "", meta_app_id: "", meta_app_secret: "" });
  const [resetPasswordResult, setResetPasswordResult] = useState(null);

  const { data: pagesData, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin_pages"],
    queryFn: fetchPages,
  });

  const pages = pagesData?.items ?? [];

  const filteredPages = pages.filter((p) =>
    p.page_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.page_username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRegister = async () => {
    if (!registerFormData.page_username || !registerFormData.page_password) {
      alert("Please fill in all fields");
      return;
    }
    try {
      await registerPage(registerFormData);
      refetch();
      setIsRegisterModalOpen(false);
      setRegisterFormData({ page_username: "", page_password: "" });
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleConnectMeta = async () => {
    if (!selectedPage) return;
    if (!metaFormData.meta_page_access_token || !metaFormData.meta_app_id || !metaFormData.meta_app_secret) {
      alert("Please fill in all Meta credentials");
      return;
    }
    try {
      await connectPageMeta(selectedPage.id, metaFormData);
      refetch();
      setIsMetaModalOpen(false);
      setSelectedPage(null);
      setMetaFormData({ meta_page_access_token: "", meta_app_id: "", meta_app_secret: "" });
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleViewDetails = async (page) => {
    setSelectedPageDetails(page);
    setDetailsLoading(true);
    try {
      const details = await fetchPage(page.id);
      setSelectedPageDetails(details);
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || err.message));
    } finally {
      setDetailsLoading(false);
    }
    setIsDetailsModalOpen(true);
  };

  const handleResetPassword = async () => {
    if (!selectedPage) return;
    try {
      const result = await adminResetPagePassword(selectedPage.id);
      setResetPasswordResult(result);
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleDelete = async (page) => {
    if (!window.confirm(`Delete page "${page.page_name}"? This cannot be undone.`)) return;
    try {
      await deletePage(page.id);
      refetch();
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleToggleBulkSelect = (pageId) => {
    const newIds = new Set(bulkSelectedIds);
    if (newIds.has(pageId)) {
      newIds.delete(pageId);
    } else {
      newIds.add(pageId);
    }
    setBulkSelectedIds(newIds);
  };

  const handleSelectAllBulk = () => {
    if (bulkSelectedIds.size === filteredPages.length) {
      setBulkSelectedIds(new Set());
    } else {
      setBulkSelectedIds(new Set(filteredPages.map((p) => p.id)));
    }
  };

  const handleExecuteBulkAction = async () => {
    if (bulkSelectedIds.size === 0 || !bulkAction) {
      alert("Select pages and action");
      return;
    }
    setBulkActionInProgress(true);
    try {
      const result = await bulkPageAction(bulkAction, Array.from(bulkSelectedIds));
      setBulkActionResult(result);
      refetch();
      setBulkSelectedIds(new Set());
      setBulkAction("");
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || err.message));
    } finally {
      setBulkActionInProgress(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-8 pb-12">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Managed Pages
            </h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Overview and management of integrated Messenger commerce pages.
            </p>
          </div>

          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
          >
            <span>+</span> Register Page
          </button>
        </div>

        {/* Filter and Content Container */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">

          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search pages or usernames..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-10 pr-4 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                🔍
              </span>
            </div>

            <div className="text-xs font-bold text-slate-400 dark:text-slate-500">
              Total Pages: <span className="text-slate-900 dark:text-white">{filteredPages.length}</span>
            </div>
          </div>

          {/* Bulk actions bar */}
          {bulkSelectedIds.size > 0 && (
            <div className="p-3 bg-brand-50 dark:bg-brand-500/10 rounded-2xl border border-brand-200 dark:border-brand-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs font-bold text-brand-900 dark:text-brand-200">
                {bulkSelectedIds.size} selected
              </span>
              <div className="flex gap-2">
                <select
                  value={bulkAction}
                  onChange={(e) => setBulkAction(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Select action...</option>
                  <option value="enable_llm">Enable LLM</option>
                  <option value="disable_llm">Disable LLM</option>
                </select>
                <button
                  onClick={handleExecuteBulkAction}
                  disabled={bulkActionInProgress}
                  className="px-4 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg transition-all disabled:opacity-50"
                >
                  {bulkActionInProgress ? "Executing..." : "Execute"}
                </button>
                <button
                  onClick={() => setBulkSelectedIds(new Set())}
                  className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
          {bulkActionResult && (
            <div className="p-2 text-xs text-green-700 bg-green-50 rounded-lg dark:bg-green-500/10 dark:text-green-300">
              ✓ {bulkActionResult.succeeded_count} succeeded, {bulkActionResult.failed_count} failed
            </div>
          )}

          {/* Data Table - Using raw HTML for better control */}
          {isLoading ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">
              Loading managed pages...
            </div>
          ) : isError ? (
            <div className="py-12 text-center text-sm font-medium text-red-600 dark:text-red-400">
              Failed to load pages data. Please try again.
            </div>
          ) : filteredPages.length === 0 ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">
              No matching pages found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={bulkSelectedIds.size === filteredPages.length && filteredPages.length > 0}
                        onChange={handleSelectAllBulk}
                        className="rounded"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Page Name</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Username</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Meta</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">LLM</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Created</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredPages.map((page) => (
                    <tr key={page.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={bulkSelectedIds.has(page.id)}
                          onChange={() => handleToggleBulkSelect(page.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                        {page.page_name || "Unnamed"}
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-slate-600 dark:text-slate-400">
                        @{page.page_username || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <MetaBadge connected={page.is_meta_connected} />
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          page.llm_enabled
                            ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                            : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300"
                        }`}>
                          {page.llm_enabled ? "Enabled" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-400">
                        {fmtDate(page.created_at)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <KebabMenu
                          items={[
                            { label: "View Details", onClick: () => handleViewDetails(page) },
                            { label: "Connect Meta", onClick: () => { setSelectedPage(page); setIsMetaModalOpen(true); } },
                            { label: "Reset Password", onClick: () => { setSelectedPage(page); setIsResetPasswordModalOpen(true); } },
                            { label: "Assign Subscription", onClick: () => { setSelectedPage(page); setIsAssignSubModalOpen(true); } },
                            { label: "Delete", onClick: () => handleDelete(page), danger: true },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Register Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-white">Register New Page</h3>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Username</label>
                <input
                  type="text"
                  value={registerFormData.page_username}
                  onChange={(e) => setRegisterFormData({ ...registerFormData, page_username: e.target.value })}
                  placeholder="e.g. shop_name"
                  required
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Password</label>
                <input
                  type="password"
                  value={registerFormData.page_password}
                  onChange={(e) => setRegisterFormData({ ...registerFormData, page_password: e.target.value })}
                  placeholder="••••••••"
                  required
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleRegister}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
              >
                Register
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Meta Connection Modal */}
      {isMetaModalOpen && selectedPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Connect Meta</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{selectedPage.page_name}</p>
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
                onClick={handleConnectMeta}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
              >
                Connect
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {isDetailsModalOpen && selectedPageDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-white">Page Details</h3>
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {detailsLoading ? (
              <p className="text-xs text-slate-600 dark:text-slate-400">Loading...</p>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-600 dark:text-slate-400 mb-1">Page Name</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedPageDetails.page_name || "—"}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-600 dark:text-slate-400 mb-1">Products</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedPageDetails.products_count || 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-600 dark:text-slate-400 mb-1">Live Products</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedPageDetails.live_products_count || 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-600 dark:text-slate-400 mb-1">Orders</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedPageDetails.orders_total || 0}</p>
                  </div>
                </div>

                {selectedPageDetails.subscription_state && (
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 dark:text-slate-400">Meta Status:</span>
                      <MetaBadge connected={selectedPageDetails.is_meta_connected} />
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 dark:text-slate-400">LLM:</span>
                      <span className="font-medium text-slate-900 dark:text-white">{selectedPageDetails.llm_enabled ? "Enabled" : "Disabled"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 dark:text-slate-400">Subscription:</span>
                      <span className="font-medium text-slate-900 dark:text-white">{selectedPageDetails.subscription_state}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {isResetPasswordModalOpen && selectedPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
            {!resetPasswordResult ? (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">Reset Password</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{selectedPage.page_name}</p>
                  </div>
                  <button
                    onClick={() => setIsResetPasswordModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  This will generate a new password for the page operator. The password will be shown once.
                </p>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setIsResetPasswordModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResetPassword}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-red-600/20 transition-all"
                  >
                    Generate
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-base font-black text-slate-900 dark:text-white">New Password</h3>
                </div>

                <div className="rounded-2xl bg-yellow-50/50 dark:bg-yellow-500/10 p-4 border border-yellow-200 dark:border-yellow-800">
                  <p className="text-xs font-mono font-bold text-yellow-900 dark:text-yellow-200 break-all">
                    {resetPasswordResult.new_password}
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Share this with the page operator. It will not be shown again.
                </p>

                <div className="flex items-center justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => {
                      setIsResetPasswordModalOpen(false);
                      setResetPasswordResult(null);
                      setSelectedPage(null);
                    }}
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Assign Subscription Modal */}
      {isAssignSubModalOpen && selectedPage && (
        <AssignSubscriptionModal
          pageId={selectedPage.id}
          pageName={selectedPage.page_name}
          onClose={() => {
            setIsAssignSubModalOpen(false);
            setSelectedPage(null);
            refetch();
          }}
        />
      )}
    </Layout>
  );
}
