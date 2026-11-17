import { useState } from "react";
import { ErrorAlert } from "../../../components/Alert";
import { Field, Modal, dangerBtn, ghostBtn, inputCls, primaryBtn } from "../../ManagerPanel/ui";

// Add a key. The provider list is fixed by the code: only OpenAI is supported now.
function AddKey({ d }) {
  const [form, setForm] = useState({ label: "", api_key: "" });
  return (
    <Modal title="Add AI API key" onClose={() => d.setModal(null)} footer={
      <>
        <button type="button" onClick={() => d.setModal(null)} className={ghostBtn}>Cancel</button>
        <button type="button" disabled={d.saving} className={primaryBtn} data-testid="ai-key-save" onClick={() => d.add(form)}>{d.saving ? "Checking…" : "Add and check"}</button>
      </>
    }>
      <ErrorAlert message={d.error} />
      <Field label="Provider">
        <select className={inputCls} value="openai" onChange={() => {}} data-testid="ai-provider"><option value="openai">OpenAI</option></select>
      </Field>
      <Field label="Name"><input autoComplete="off" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className={inputCls} placeholder="Main key" data-testid="ai-key-label" /></Field>
      <Field label="API key" hint="Stored encrypted. It is never shown again, only the last 4 characters.">
        <input type="password" autoComplete="new-password" value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} className={inputCls} placeholder="sk-..." data-testid="ai-key-value" />
      </Field>
    </Modal>
  );
}

function EditKey({ d, row }) {
  const [form, setForm] = useState({ label: row.label, api_key: "" });
  return (
    <Modal title={`Edit ${row.label}`} onClose={() => d.setModal(null)} footer={
      <>
        <button type="button" onClick={() => d.setModal(null)} className={ghostBtn}>Cancel</button>
        <button type="button" disabled={d.saving} className={primaryBtn} data-testid="ai-key-update"
          onClick={() => d.edit(row, { label: form.label, ...(form.api_key ? { api_key: form.api_key } : {}) })}>{d.saving ? "Saving…" : "Save"}</button>
      </>
    }>
      <ErrorAlert message={d.error} />
      <Field label="Name"><input autoComplete="off" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className={inputCls} /></Field>
      <Field label="Replace the key (optional)" hint={row.is_active ? "This key is active: a new value is used within seconds. Press Check afterwards to test it." : "Leave empty to keep the current key."}>
        <input type="password" autoComplete="new-password" value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} className={inputCls} placeholder="sk-..." />
      </Field>
    </Modal>
  );
}

function DeleteKey({ d, row }) {
  return (
    <Modal title={`Delete ${row.label}?`} onClose={() => d.setModal(null)} footer={
      <>
        <button type="button" onClick={() => d.setModal(null)} className={ghostBtn}>Cancel</button>
        <button type="button" disabled={!!d.busyId} className={dangerBtn} data-testid="ai-key-confirm-delete" onClick={() => d.remove(row)}>{d.busyId ? "Deleting…" : "Delete"}</button>
      </>
    }>
      <ErrorAlert message={d.error} />
      <p className="text-sm text-slate-600 dark:text-slate-400">The key (…{row.key_hint}) is removed from the system. This cannot be undone.</p>
    </Modal>
  );
}

export default function KeyModals({ d }) {
  if (d.modal?.mode === "add") return <AddKey d={d} />;
  if (d.modal?.mode === "edit") return <EditKey d={d} row={d.modal.row} />;
  if (d.modal?.mode === "delete") return <DeleteKey d={d} row={d.modal.row} />;
  return null;
}
