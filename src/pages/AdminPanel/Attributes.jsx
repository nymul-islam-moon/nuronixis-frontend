import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchAttributes, createAttribute, updateAttribute, deleteAttribute } from "../../api";
import { card, inputCls, primaryBtn, ghostBtn, dangerBtn, Field, Modal, Badge } from "../ManagerPanel/ui";

// Admin → Attributes: the attribute NAMES every shop can use on a product's variants (Size, Colour, ...).
// Shop owners type the values themselves. A name can be renamed, reordered and switched off; its key never changes.
export default function Attributes() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin-attributes"], queryFn: fetchAttributes });
  useAuthGuard(list.error);
  const [modal, setModal] = useState(null);       // {mode: "create"} | {mode: "edit", row} | {mode: "delete", row}
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const items = list.data?.items || [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-attributes"] });

  async function run(fn, after) {
    setBusy(true); setError(null); setNotice(null);
    try { const r = await fn(); refresh(); after?.(r); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const openCreate = () => { setName(""); setError(null); setModal({ mode: "create" }); };
  const openEdit = (row) => { setName(row.name); setError(null); setModal({ mode: "edit", row }); };

  // Move a row one place; every row whose position changed is saved with its new order number.
  const move = (index, step) => {
    const next = [...items];
    const target = index + step;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    run(() => Promise.all(next.map((a, i) => (a.sort_order === i + 1 ? null : updateAttribute(a.id, { sort_order: i + 1 })))));
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Attributes</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">The names shops can use for product variants, like Size or Colour. Shop owners type the values themselves.</p>
          </div>
          <button type="button" onClick={openCreate} className={primaryBtn} data-testid="new-attribute"><span>+</span> New attribute</button>
        </div>
        <SuccessAlert message={notice} />
        <ErrorAlert message={!modal ? (error || (list.error && list.error.message)) : null} />

        <div className={`${card} p-4 sm:p-6`}>
          {list.isLoading ? <div className="py-10 text-center text-sm text-slate-400">Loading…</div>
            : items.length === 0 ? <div className="py-10 text-center text-sm text-slate-400" data-testid="no-attributes">No attributes yet. Add the first one, for example Size.</div>
            : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <tr>{["Order", "Name", "Key", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {items.map((a, i) => (
                      <tr key={a.id} data-testid="attribute-row">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button type="button" disabled={busy || i === 0} onClick={() => move(i, -1)} className={`${ghostBtn} mr-1`} aria-label={`Move ${a.name} up`}>↑</button>
                          <button type="button" disabled={busy || i === items.length - 1} onClick={() => move(i, 1)} className={ghostBtn} aria-label={`Move ${a.name} down`}>↓</button>
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">{a.name}</td>
                        <td className="px-4 py-3 text-xs font-mono text-slate-500">{a.key}</td>
                        <td className="px-4 py-3"><Badge value={a.is_active ? "active" : "rejected"} label={a.is_active ? "On" : "Off"} /></td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button type="button" onClick={() => openEdit(a)} className={`${ghostBtn} mr-2`} data-testid="edit-attribute">Edit</button>
                          <button type="button" onClick={() => { setError(null); setModal({ mode: "delete", row: a }); }} className={ghostBtn} data-testid="delete-attribute">Delete</button>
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
        <Modal title="New attribute" onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" disabled={busy} className={primaryBtn} data-testid="create-attribute"
              onClick={() => run(() => createAttribute({ name }), () => { setModal(null); setNotice("Attribute added."); })}>{busy ? "Adding…" : "Add"}</button>
          </>
        }>
          <ErrorAlert message={error} />
          <Field label="Name" hint="Only the name, like Size, Colour or Fabric. Shop owners type the values.">
            <input autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} data-testid="attribute-name" />
          </Field>
        </Modal>
      )}

      {modal?.mode === "delete" && (
        <Modal title={`Delete ${modal.row.name}?`} onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" disabled={busy} className={dangerBtn} data-testid="confirm-delete-attribute"
              onClick={() => run(() => deleteAttribute(modal.row.id), () => { setModal(null); setNotice(`${modal.row.name} deleted.`); })}>{busy ? "Deleting…" : "Delete"}</button>
          </>
        }>
          <ErrorAlert message={error} />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This removes the name for every shop. If any product already uses it, it cannot be deleted: switch it off instead (Edit, then Switch off).
          </p>
        </Modal>
      )}

      {modal?.mode === "edit" && (
        <Modal title={`Edit ${modal.row.name}`} onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" disabled={busy} className={primaryBtn}
              onClick={() => run(() => updateAttribute(modal.row.id, { name }), () => { setModal(null); setNotice("Attribute saved."); })}>Save</button>
          </>
        }>
          <ErrorAlert message={error} />
          <Field label="Name"><input autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {modal.row.is_active ? "On. Shops can use this name on new variants." : "Off. Shops cannot pick it; products that already use it keep their values."}
            </p>
            <button type="button" disabled={busy} className={ghostBtn} data-testid="toggle-attribute"
              onClick={() => run(() => updateAttribute(modal.row.id, { is_active: !modal.row.is_active }), () => { setModal(null); setNotice(modal.row.is_active ? "Attribute switched off." : "Attribute switched on."); })}>
              {modal.row.is_active ? "Switch off" : "Switch on"}
            </button>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
