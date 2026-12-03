import { useState } from "react";
import PageAvatar from "../../components/PageAvatar";
import { useNavigate } from "react-router-dom";
import ManagerPicker from "../../components/ManagerPicker";
import Layout from "../../components/Layout";
import GeneratedPasswordModal from "../../components/GeneratedPasswordModal";
import KebabMenu from "../../components/KebabMenu";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert } from "../../components/Alert";
import DataTable from "../../components/DataTable";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useServerTable } from "../../hooks/useServerTable";
import {
  fetchList,
  registerPage,
  deletePage,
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
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [registerFormData, setRegisterFormData] = useState({ page_username: "", page_password: "", manager_id: "" });
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState(null);
  const [secret, setSecret] = useState(null);      // {login, password} of a password the system generated

  // Paging, search and sort run on the server: one page of Pages per request.
  const table = useServerTable({
    name: "admin-pages",
    fetcher: (params, opts) => fetchList("/api/admin/pages", params, opts),
    defaults: { sort: "created_at", order: "desc", filters: { meta: "" } },
  });
  const refetch = table.refresh;

  // Every Page belongs to a manager: the register form needs one, and unassigned (older) Pages can get one.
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
      <div className="page-wrap">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-title">
              Managed Pages
            </h1>
            <p className="page-sub">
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

        <DataTable
          table={table}
          title="Pages"
          searchPlaceholder="Search pages or usernames..."
          empty={{ title: "No pages yet", body: "Register a page to get started." }}
          toolbar={
            <select value={table.filters.meta} onChange={(e) => table.setFilter("meta", e.target.value)} aria-label="Meta status"
              className="h-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-3 text-xs font-medium text-slate-900 dark:text-white">
              <option value="">All pages</option>
              <option value="true">Meta connected</option>
              <option value="false">Meta pending</option>
            </select>
          }
          columns={[
            { key: "name", header: "Page Name", sort: "page_name", render: (page) => (
              <span className="flex items-center gap-3 font-semibold text-slate-900 dark:text-white">
                <PageAvatar name={page.page_name} url={page.profile_picture_url} className="w-8 h-8 rounded-full" textClass="text-sm" />
                {page.page_name || "Unnamed"}
              </span>
            ) },
            { key: "manager", header: "Manager", render: (page) => (
              <span className="text-xs font-semibold" data-testid="page-manager">
                {page.manager_name || <span className="text-amber-600 dark:text-amber-400">Unassigned</span>}
              </span>
            ) },
            { key: "orders_done", header: "Orders done", headClassName: "text-right", className: "text-right", render: (page) => (
              <span className="text-sm font-bold text-slate-900 dark:text-white" data-testid="page-orders-done">{(page.orders_completed ?? 0).toLocaleString()}</span>
            ) },
            { key: "customers_done", header: "Customers", headClassName: "text-right", className: "text-right", render: (page) => (
              <span className="text-sm font-bold text-slate-900 dark:text-white" data-testid="page-customers-done">{(page.customers_completed ?? 0).toLocaleString()}</span>
            ) },
            { key: "meta", header: "Meta", sort: "is_meta_connected", render: (page) => <MetaBadge connected={page.is_meta_connected} /> },
            { key: "llm", header: "LLM", render: (page) => {
              const isEnabled = page.is_meta_connected && page.subscription_state === "active" && page.bot_active;
              return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  isEnabled ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300" : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300"}`}>
                  {isEnabled ? "Enabled" : "Disabled"}
                </span>
              );
            } },
            { key: "actions", header: "Actions", headClassName: "text-right", className: "text-right", render: (page) => (
              <KebabMenu
                items={[
                  { label: "View", onClick: () => navigate(`/console/pages/${page.id}`) },
                  { label: "Change manager", onClick: () => { setAssignTarget(page); setAssignManagerId(page.manager_id || ""); setAssignError(null); } },
                  "divider",
                  { label: "Delete", onClick: () => pageDelete.open(page), danger: true },
                ]}
              />
            ) },
          ]}
        />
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
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Change manager</h3>
            <p className="text-xs text-slate-500">{assignTarget.page_name || assignTarget.page_username}</p>
            <ErrorAlert message={assignError} />
            <ManagerPicker value={assignManagerId} valueLabel={assignTarget.manager_name || ""} allowClear placeholder="No manager — search to choose"
              onChange={(m) => setAssignManagerId(m?.id || "")} testId="assign-manager" />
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
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Register New Page</h3>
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
                <ManagerPicker value={registerFormData.manager_id} placeholder="Choose a manager…"
                  onChange={(m) => setRegisterFormData({ ...registerFormData, manager_id: m?.id || "" })} testId="register-manager" />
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
