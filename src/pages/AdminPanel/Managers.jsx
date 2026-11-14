import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchManagers, createManager, updateManager, resetManagerPassword, deleteManager } from "../../api";
import { card, inputCls, primaryBtn, ghostBtn, dangerBtn, Field, Modal, Badge, dateOnly } from "../ManagerPanel/ui";

// Admin → Managers: the sales accounts. Create, edit, disable, reset a password. A password is shown once.
export default function Managers() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin-managers"], queryFn: fetchManagers });
  useAuthGuard(list.error);
  const [modal, setModal] = useState(null);       // {mode: "create"} | {mode: "edit", row} | {mode: "delete", row} | {mode: "secret", email, password}
  const [form, setForm] = useState({ email: "", full_name: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const items = list.data?.items || [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-managers"] });

  async function run(fn, after) {
    setBusy(true); setError(null); setNotice(null);
    try { const r = await fn(); refresh(); after?.(r); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const openCreate = () => { setForm({ email: "", full_name: "", phone: "", password: "" }); setError(null); setModal({ mode: "create" }); };
  const openEdit = (row) => { setForm({ email: row.email, full_name: row.full_name || "", phone: row.phone || "", password: "" }); setError(null); setModal({ mode: "edit", row }); };

  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Managers</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Sales accounts that register Pages and ask for subscriptions. Every Page belongs to one manager.</p>
          </div>
          <button type="button" onClick={openCreate} className={primaryBtn} data-testid="new-manager"><span>+</span> New manager</button>
        </div>
        <SuccessAlert message={notice} />
        <ErrorAlert message={!modal ? (error || (list.error && list.error.message)) : null} />

        <div className={`${card} p-4 sm:p-6`}>
          {list.isLoading ? <div className="py-10 text-center text-sm text-slate-400">Loading…</div>
            : items.length === 0 ? <div className="py-10 text-center text-sm text-slate-400" data-testid="no-managers">No managers yet. Create the first one, then register Pages under it.</div>
            : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <tr>{["Name", "Email", "Phone", "Pages", "Since", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {items.map((m) => (
                      <tr key={m.id} data-testid="manager-row">
                        <td className="px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">{m.full_name}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{m.email}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{m.phone || "—"}</td>
                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{m.pages}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{dateOnly(m.created_at)}</td>
                        <td className="px-4 py-3"><Badge value={m.is_active ? "active" : "rejected"} label={m.is_active ? "Active" : "Disabled"} /></td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button type="button" onClick={() => openEdit(m)} className={`${ghostBtn} mr-2`} data-testid="edit-manager">Edit</button>
                          <button type="button" disabled={busy} className={ghostBtn} data-testid="reset-password"
                            onClick={() => run(() => resetManagerPassword(m.id), (r) => setModal({ mode: "secret", email: m.email, password: r.password }))}>Reset password</button>
                          <button type="button" onClick={() => { setError(null); setModal({ mode: "delete", row: m }); }} className={`${ghostBtn} ml-2`} data-testid="delete-manager">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </div>

      {modal?.mode === "create" && (
        <Modal title="New manager" onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" disabled={busy} className={primaryBtn} data-testid="create-manager"
              onClick={() => run(() => createManager(form), (r) => setModal({ mode: "secret", email: r.email, password: r.password }))}>{busy ? "Creating…" : "Create"}</button>
          </>
        }>
          <ErrorAlert message={error} />
          <Field label="Name"><input autoComplete="off" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} data-testid="m-name" /></Field>
          <Field label="Email (the login)"><input autoComplete="off" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} data-testid="m-email" /></Field>
          <Field label="Phone (optional)"><input autoComplete="off" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></Field>
          <Field label="Password (optional)" hint="Leave empty to generate one. At least 8 characters."><input autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} /></Field>
        </Modal>
      )}

      {modal?.mode === "delete" && (
        <Modal title={`Delete ${modal.row.full_name}?`} onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" disabled={busy} className={dangerBtn} data-testid="confirm-delete-manager"
              onClick={() => run(() => deleteManager(modal.row.id), (r) => { setModal(null); setNotice(`${modal.row.full_name} deleted. ${r.pages_unassigned} Page${r.pages_unassigned === 1 ? "" : "s"} now ${r.pages_unassigned === 1 ? "has" : "have"} no manager.`); })}>{busy ? "Deleting…" : "Delete"}</button>
          </>
        }>
          <ErrorAlert message={error} />
          <p className="text-sm text-slate-600 dark:text-slate-400" data-testid="delete-manager-text">
            {modal.row.pages > 0
              ? `${modal.row.pages} Page${modal.row.pages === 1 ? "" : "s"} of this manager will have no manager afterwards. The Pages and their data stay.`
              : "This manager has no Pages."}
            {" "}Their requests are removed and they can no longer sign in. This cannot be undone. To keep the account, disable it instead (Edit, then Disable).
          </p>
        </Modal>
      )}

      {modal?.mode === "edit" && (
        <Modal title={`Edit ${modal.row.full_name}`} onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" disabled={busy} className={primaryBtn}
              onClick={() => run(() => updateManager(modal.row.id, { full_name: form.full_name, phone: form.phone }), () => { setModal(null); setNotice("Manager updated."); })}>Save</button>
          </>
        }>
          <ErrorAlert message={error} />
          <Field label="Name"><input autoComplete="off" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} /></Field>
          <Field label="Phone"><input autoComplete="off" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></Field>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">{modal.row.is_active ? "Active. The manager can sign in." : "Disabled. The manager cannot sign in; their Pages stay as they are."}</p>
            <button type="button" disabled={busy} className={ghostBtn} data-testid="toggle-active"
              onClick={() => run(() => updateManager(modal.row.id, { is_active: !modal.row.is_active }), () => { setModal(null); setNotice(modal.row.is_active ? "Manager disabled." : "Manager enabled."); })}>
              {modal.row.is_active ? "Disable" : "Enable"}
            </button>
          </div>
        </Modal>
      )}

      {modal?.mode === "secret" && (
        <Modal title="Copy the password now" onClose={() => setModal(null)} footer={<button type="button" onClick={() => setModal(null)} className={primaryBtn}>Done</button>}>
          <p className="text-xs text-slate-600 dark:text-slate-400">It is shown only once. Send it to the manager privately.</p>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 space-y-1">
            <p className="text-xs text-slate-500">Login: <span className="font-semibold text-slate-900 dark:text-white">{modal.email}</span></p>
            <p className="text-xs text-slate-500">Password: <span className="font-mono text-sm font-bold text-slate-900 dark:text-white" data-testid="secret-password">{modal.password}</span></p>
          </div>
          <button type="button" className={ghostBtn} onClick={() => navigator.clipboard?.writeText(`${modal.email}\n${modal.password}`)}>Copy login and password</button>
        </Modal>
      )}
    </Layout>
  );
}
