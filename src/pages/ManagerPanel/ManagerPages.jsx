import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import PageAvatar from "../../components/PageAvatar";
import GeneratedPasswordModal from "../../components/GeneratedPasswordModal";
import DataTable from "../../components/DataTable";
import { useServerTable } from "../../hooks/useServerTable";
import { fetchList, managerRegisterPage } from "../../api";
import { card, inputCls, primaryBtn, ghostBtn, Field, Modal, Badge } from "./ui";

// Manager → Pages: only the Pages this manager registered.
export default function ManagerPages() {
  const navigate = useNavigate();
  const table = useServerTable({
    name: "manager-pages",
    fetcher: (params, opts) => fetchList("/api/manager/pages", params, opts),
    defaults: { sort: "created_at", order: "desc" },
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ page_username: "", page_password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [secret, setSecret] = useState(null);      // {login, password} of a password the system generated

  async function register() {
    if (!form.page_username.trim()) { setError("Fill in the username."); return; }
    setBusy(true); setError(null);
    try {
      const r = await managerRegisterPage({ page_username: form.page_username.trim(), page_password: form.page_password });
      if (r.generated_password) setSecret({ login: r.page_username, password: r.generated_password });
      setNotice(`Page registered. Give the owner the username "${form.page_username.trim()}" and the password; they connect their Facebook Page themselves.`);
      setOpen(false); setForm({ page_username: "", page_password: "" });
      table.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    { key: "page", header: "Page", sort: "page_name", firstOrder: "asc", render: (p) => (
      <span className="flex items-center gap-3 text-sm font-semibold text-slate-900 dark:text-white" data-testid="page-row">
        <PageAvatar name={p.page_name} url={p.profile_picture_url} className="w-8 h-8 rounded-full" textClass="text-sm" />
        {p.page_name || "Not connected yet"}
      </span>
    ) },
    { key: "username", header: "Username", sort: "page_username", firstOrder: "asc", render: (p) => <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{p.page_username}</span> },
    { key: "facebook", header: "Facebook", render: (p) => <Badge value={p.is_meta_connected ? "active" : "pending"} label={p.is_meta_connected ? "Connected" : "Pending"} /> },
    { key: "subscription", header: "Subscription", render: (p) => <Badge value={p.subscription_state} /> },
    { key: "days", header: "Days left", render: (p) => <span className="text-sm text-slate-700 dark:text-slate-300">{p.days_left}</span> },
    { key: "view", header: "", className: "text-right", render: (p) => <button type="button" onClick={() => navigate(`/console/pages/${p.id}`)} className={ghostBtn} data-testid="view-page">View</button> },
  ];

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Pages</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">The Pages you registered, with their connection and subscription status.</p>
          </div>
          <button type="button" onClick={() => { setOpen(true); setError(null); }} className={primaryBtn} data-testid="register-page"><span>+</span> Create</button>
        </div>
        <SuccessAlert message={notice} />

        <DataTable
          table={table} title="Pages" searchPlaceholder="Search pages or usernames…" columns={columns}
          empty={{ title: "No Pages yet", body: 'Press "Create" to add the first one.' }}
        />
      </div>

      {open && (
        <Modal title="Register New Page" onClose={() => setOpen(false)} footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={ghostBtn}>Cancel</button>
            <button type="button" onClick={register} disabled={busy} className={primaryBtn}>{busy ? "Registering…" : "Register"}</button>
          </>
        }>
          <ErrorAlert message={error} />
          <Field label="Username" hint="The page owner signs in with this."><input autoComplete="off" value={form.page_username} onChange={(e) => setForm({ ...form, page_username: e.target.value })} placeholder="e.g. shop_name" className={inputCls} /></Field>
          <Field label="Password (optional)" hint="Leave empty to generate one. It is shown once, with a copy button."><input autoComplete="new-password" type="password" value={form.page_password} onChange={(e) => setForm({ ...form, page_password: e.target.value })} placeholder="Leave empty to generate" className={inputCls} data-testid="page-password" /></Field>
        </Modal>
      )}
      {secret && <GeneratedPasswordModal login={secret.login} password={secret.password} who="the page owner" onClose={() => setSecret(null)} />}
    </Layout>
  );
}
