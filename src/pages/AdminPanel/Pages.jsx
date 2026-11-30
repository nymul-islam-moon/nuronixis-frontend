import { useState } from "react";
import PageAvatar from "../../components/PageAvatar";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import GeneratedPasswordModal from "../../components/GeneratedPasswordModal";
import KebabMenu from "../../components/KebabMenu";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { QK } from "../../lib/queryKeys";
import {
  fetchPages,
  registerPage,
  deletePage,
  fetchManagers,
  reassignPageManager,
} from "../../api";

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
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [registerFormData, setRegisterFormData] = useState({ page_username: "", page_password: "", manager_id: "" });
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState(null);
  const [secret, setSecret] = useState(null);      // {login, password} of a password the system generated

  const { data: pagesData, isLoading, isError, error, refetch } = useQuery({
    queryKey: QK.ADMIN_PAGES,
    queryFn: fetchPages,
  });
  useAuthGuard(error);

  const pages = pagesData?.items ?? [];

  // Every Page belongs to a manager: the register form needs one, and unassigned (older) Pages can get one.
  const { data: managersData } = useQuery({ queryKey: ["admin-managers"], queryFn: fetchManagers });
  const managers = (managersData?.items ?? []).filter((m) => m.is_active);
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignManagerId, setAssignManagerId] = useState("");
  const [assignError, setAssignError] = useState(null);
  const selectCls = "w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500";
  const handleAssign = async () => {
    setAssignError(null);
    try {
      await reassignPageManager(assignTarget.id, assignManagerId);
      setAssignTarget(null);
      refetch();
    } catch (err) {
      setAssignError(err.message);
    }
  };

  const filteredPages = pages.filter((p) =>
    p.page_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.page_username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRegister = async () => {
    if (!registerFormData.page_username) {
      setRegisterError("Enter the username");
      return;
    }
    if (!registerFormData.manager_id) {
      setRegisterError("Choose the manager this Page belongs to. Create a manager first if there is none.");
      return;
    }
    setRegisterError(null);
    setRegistering(true);
    try {
      const r = await registerPage(registerFormData);
      if (r.generated_password) setSecret({ login: r.page_username, password: r.generated_password });
      refetch();
      setIsRegisterModalOpen(false);
      setRegisterFormData({ page_username: "", page_password: "", manager_id: "" });
    } catch (err) {
      setRegisterError(err.response?.data?.detail || err.message);
    } finally {
      setRegistering(false);
    }
  };

  const pageDelete = useConfirmAction(async (page) => {
    await deletePage(page.id);
    refetch();
  });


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
            <span>+</span> Create
          </button>
        </div>

        {/* Filter and Content Container */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">

          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <input autoComplete="off"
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
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Page Name</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Manager</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">Orders done</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">Customers</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Meta</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">LLM</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredPages.map((page) => (
                    <tr key={page.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                        <span className="flex items-center gap-3">
                          <PageAvatar name={page.page_name} url={page.profile_picture_url} className="w-8 h-8 rounded-full" textClass="text-sm" />
                          {page.page_name || "Unnamed"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-700 dark:text-slate-300" data-testid="page-manager">
                        {page.manager_name || <span className="text-amber-600 dark:text-amber-400">Unassigned</span>}
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-bold text-slate-900 dark:text-white" data-testid="page-orders-done">
                        {(page.orders_completed ?? 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-bold text-slate-900 dark:text-white" data-testid="page-customers-done">
                        {(page.customers_completed ?? 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <MetaBadge connected={page.is_meta_connected} />
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const canEnableLLM = page.is_meta_connected && page.subscription_state === "active";
                          const isEnabled = canEnableLLM && page.bot_active;
                          return (
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              isEnabled
                                ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                                : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300"
                            }`}>
                              {isEnabled ? "Enabled" : "Disabled"}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <KebabMenu
                          items={[
                            { label: "View", onClick: () => navigate(`/console/pages/${page.id}`) },
                            { label: "Change manager", onClick: () => { setAssignTarget(page); setAssignManagerId(page.manager_id || ""); setAssignError(null); } },
                            "divider",
                            { label: "Delete", onClick: () => pageDelete.open(page), danger: true },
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

      <ConfirmModal
        {...pageDelete.modalProps}
        title="Delete Page"
        confirmText="Delete Page"
        message={pageDelete.target && (
          <>Are you sure you want to delete <strong className="text-slate-900 dark:text-white font-bold">{pageDelete.target.page_name || pageDelete.target.page_username}</strong>? The page and its account data will be permanently removed.</>
        )}
      />

      {/* Change manager */}
      {assignTarget && (
        <div className="fixed inset-0 z-[100010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white">Change manager</h3>
            <p className="text-xs text-slate-500">{assignTarget.page_name || assignTarget.page_username}</p>
            <ErrorAlert message={assignError} />
            <select value={assignManagerId} onChange={(e) => setAssignManagerId(e.target.value)} className={selectCls} data-testid="assign-manager">
              <option value="">No manager</option>
              {managers.map((m) => <option key={m.id} value={m.id}>{m.full_name} ({m.email})</option>)}
            </select>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button onClick={() => setAssignTarget(null)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl">Cancel</button>
              <button onClick={handleAssign} className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Register Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-[100010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-white">Register New Page</h3>
              <button
                onClick={() => { setIsRegisterModalOpen(false); setRegisterError(null); }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <ErrorAlert message={registerError} />
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Username</label>
                <input autoComplete="off"
                  type="text"
                  value={registerFormData.page_username}
                  onChange={(e) => setRegisterFormData({ ...registerFormData, page_username: e.target.value })}
                  placeholder="e.g. shop_name"
                  required
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Manager</label>
                <select value={registerFormData.manager_id}
                  onChange={(e) => setRegisterFormData({ ...registerFormData, manager_id: e.target.value })}
                  className={selectCls} data-testid="register-manager">
                  <option value="">Choose a manager…</option>
                  {managers.map((m) => <option key={m.id} value={m.id}>{m.full_name} ({m.email})</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Password (optional)</label>
                <input autoComplete="new-password"
                  type="password"
                  value={registerFormData.page_password}
                  onChange={(e) => setRegisterFormData({ ...registerFormData, page_password: e.target.value })}
                  placeholder="Leave empty to generate"
                  data-testid="register-password"
                  className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Leave empty to generate one. It is shown once, with a copy button.</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => { setIsRegisterModalOpen(false); setRegisterError(null); }}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleRegister}
                disabled={registering}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {registering && (
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {registering ? "Registering…" : "Register"}
              </button>
            </div>
          </div>
        </div>
      )}

      {secret && <GeneratedPasswordModal login={secret.login} password={secret.password} who="the page owner" onClose={() => setSecret(null)} />}
    </Layout>
  );
}
