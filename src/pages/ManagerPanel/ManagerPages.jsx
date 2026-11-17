import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import PageAvatar from "../../components/PageAvatar";
import GeneratedPasswordModal from "../../components/GeneratedPasswordModal";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { managerPages, managerRegisterPage } from "../../api";
import { card, inputCls, primaryBtn, ghostBtn, Field, Modal, Badge } from "./ui";

// Manager → Pages: only the Pages this manager registered.
export default function ManagerPages() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["manager-pages"], queryFn: managerPages });
  useAuthGuard(list.error);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ page_username: "", page_password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [secret, setSecret] = useState(null);      // {login, password} of a password the system generated

  const items = (list.data?.items || []).filter((p) =>
    `${p.page_name || ""} ${p.page_username}`.toLowerCase().includes(search.toLowerCase()));

  async function register() {
    if (!form.page_username.trim()) { setError("Fill in the username."); return; }
    setBusy(true); setError(null);
    try {
      const r = await managerRegisterPage({ page_username: form.page_username.trim(), page_password: form.page_password });
      if (r.generated_password) setSecret({ login: r.page_username, password: r.generated_password });
      setNotice(`Page registered. Give the owner the username "${form.page_username.trim()}" and the password; they connect their Facebook Page themselves.`);
      setOpen(false); setForm({ page_username: "", page_password: "" });
      qc.invalidateQueries({ queryKey: ["manager-pages"] });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Pages</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">The Pages you registered, with their connection and subscription status.</p>
          </div>
          <button type="button" onClick={() => { setOpen(true); setError(null); }} className={primaryBtn} data-testid="register-page"><span>+</span> Register Page</button>
        </div>
        <SuccessAlert message={notice} />

        <div className={`${card} p-4 sm:p-6 space-y-4`}>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <input autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search pages or usernames..." className={`${inputCls} sm:w-72`} />
            <div className="text-xs font-bold text-slate-400">Total: <span className="text-slate-900 dark:text-white" data-testid="page-count">{items.length}</span></div>
          </div>
          {list.isLoading ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">Loading…</div>
          ) : list.isError ? (
            <ErrorAlert message={list.error.message} />
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400" data-testid="no-pages">No Pages yet. Press "Register Page" to add the first one.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                  <tr>
                    {["Page", "Username", "Facebook", "Subscription", "Days left", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {items.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20" data-testid="page-row">
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white">
                        <span className="flex items-center gap-3">
                          <PageAvatar name={p.page_name} url={p.profile_picture_url} className="w-8 h-8 rounded-full" textClass="text-sm" />
                          {p.page_name || "Not connected yet"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-600 dark:text-slate-400">{p.page_username}</td>
                      <td className="px-4 py-3"><Badge value={p.is_meta_connected ? "active" : "pending"} label={p.is_meta_connected ? "Connected" : "Pending"} /></td>
                      <td className="px-4 py-3"><Badge value={p.subscription_state} /></td>
                      <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{p.days_left}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => navigate(`/console/pages/${p.id}`)} className={ghostBtn} data-testid="view-page">View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
