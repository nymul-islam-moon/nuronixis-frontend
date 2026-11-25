import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { siteFaqApi } from "../../../api";
import { ErrorAlert, SuccessAlert } from "../../../components/Alert";
import { ConfirmModal, Modal, ModalHeader } from "../../../components/Modal";
import { card } from "../../../lib/uiClasses";

// Admin → Settings → Home page → FAQ: the home page's questions in English and Bangla.
// Add, edit, hide, order (arrows) and delete.

const EMPTY = { question_en: "", answer_en: "", question_bn: "", answer_bn: "", is_active: true };
const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";
const btn = "rounded-xl px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-40";
const ghost = `${btn} border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800`;

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function FaqForm({ value, onChange }) {
  const set = (k) => (e) => onChange({ ...value, [k]: k === "is_active" ? e.target.checked : e.target.value });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">English</p>
          <Field label="Question"><input className={input} value={value.question_en} onChange={set("question_en")} maxLength={200} data-testid="faq-q-en" /></Field>
          <Field label="Answer"><textarea className={`${input} min-h-[110px]`} value={value.answer_en} onChange={set("answer_en")} maxLength={1500} data-testid="faq-a-en" /></Field>
        </div>
        <div className="space-y-3" lang="bn">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">বাংলা</p>
          <Field label="প্রশ্ন"><input className={input} value={value.question_bn} onChange={set("question_bn")} maxLength={200} data-testid="faq-q-bn" /></Field>
          <Field label="উত্তর"><textarea className={`${input} min-h-[110px]`} value={value.answer_bn} onChange={set("answer_bn")} maxLength={1500} data-testid="faq-a-bn" /></Field>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <input type="checkbox" checked={value.is_active} onChange={set("is_active")} className="h-4 w-4 accent-brand-600" />
        Show on the home page
      </label>
      <p className="text-[11px] text-slate-400">Talk about what shop owners get, never about how the system works inside.</p>
    </div>
  );
}

export default function FaqTab() {
  const qc = useQueryClient();
  const { data: faqs = [], isLoading, error: loadError } = useQuery({ queryKey: ["admin-faqs"], queryFn: siteFaqApi.list });
  const [editing, setEditing] = useState(null);           // null | { id?, ...fields }
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const run = async (fn, done) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: ["admin-faqs"] });
      qc.invalidateQueries({ queryKey: ["home-content"] });
      if (done) setNotice(done);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const { id, position: _p, updated_at: _u, ...body } = editing;
    if (["question_en", "answer_en", "question_bn", "answer_bn"].some((k) => !String(body[k] || "").trim())) {
      setError("Write the question and the answer in both English and Bangla.");
      return;
    }
    const okSaved = await run(() => (id ? siteFaqApi.update(id, body) : siteFaqApi.create(body)), id ? "Question saved." : "Question added.");
    if (okSaved) setEditing(null);
  };
  const move = (i, dir) => {
    const ids = faqs.map((f) => f.id);
    const j = i + dir;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => siteFaqApi.reorder(ids));
  };
  const toggle = (f) => run(() => siteFaqApi.update(f.id, { is_active: !f.is_active }));

  return (
    <div className="space-y-4" data-testid="faq-tab">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {faqs.length} question{faqs.length === 1 ? "" : "s"} · {faqs.filter((f) => f.is_active).length} shown on the home page
        </p>
        <button type="button" onClick={() => { setError(null); setEditing({ ...EMPTY }); }} data-testid="faq-add"
          className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-500">+ Add question</button>
      </div>
      {notice && <SuccessAlert message={notice} />}
      <ErrorAlert message={!editing ? error || loadError?.message : null} />

      <div className={`${card} hidden overflow-x-auto md:block`}>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="px-4 py-3 w-20">Order</th><th className="px-4 py-3">Question</th><th className="px-4 py-3 w-28">Status</th><th className="px-4 py-3 w-40 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>}
            {!isLoading && faqs.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No questions yet. Add the first one.</td></tr>}
            {faqs.map((f, i) => (
              <tr key={f.id} data-testid="faq-row" className={f.is_active ? "" : "opacity-60"}>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button type="button" aria-label="Move up" disabled={busy || i === 0} onClick={() => move(i, -1)} className={ghost}>↑</button>
                    <button type="button" aria-label="Move down" disabled={busy || i === faqs.length - 1} onClick={() => move(i, 1)} className={ghost}>↓</button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="font-bold text-slate-900 dark:text-white">{f.question_en}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400" lang="bn">{f.question_bn}</p>
                </td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => toggle(f)} disabled={busy} data-testid="faq-toggle"
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${f.is_active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                    {f.is_active ? "Shown" : "Hidden"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button type="button" className={ghost} onClick={() => { setError(null); setEditing({ ...f }); }} data-testid="faq-edit">Edit</button>
                    <button type="button" className={`${btn} border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10`} onClick={() => setDeleting(f)} data-testid="faq-delete">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden" data-testid="faq-cards">
        {isLoading && <p className="px-1 py-6 text-center text-sm text-slate-400">Loading…</p>}
        {!isLoading && faqs.length === 0 && <p className="px-1 py-6 text-center text-sm text-slate-400">No questions yet. Add the first one.</p>}
        {faqs.map((f, i) => (
          <div key={f.id} data-testid="faq-card" className={`${card} space-y-3 p-4 ${f.is_active ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white">{f.question_en}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400" lang="bn">{f.question_bn}</p>
              </div>
              <button type="button" onClick={() => toggle(f)} disabled={busy}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${f.is_active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                {f.is_active ? "Shown" : "Hidden"}
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex gap-1">
                <button type="button" aria-label="Move up" disabled={busy || i === 0} onClick={() => move(i, -1)} className={ghost}>↑</button>
                <button type="button" aria-label="Move down" disabled={busy || i === faqs.length - 1} onClick={() => move(i, 1)} className={ghost}>↓</button>
              </div>
              <div className="flex gap-2">
                <button type="button" className={ghost} onClick={() => { setError(null); setEditing({ ...f }); }}>Edit</button>
                <button type="button" className={`${btn} border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10`} onClick={() => setDeleting(f)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={!!editing} onClose={() => !busy && setEditing(null)} size="2xl">
        <ModalHeader title={editing?.id ? "Edit question" : "Add question"} onClose={() => !busy && setEditing(null)} />
        {editing && <FaqForm value={editing} onChange={setEditing} />}
        <div className="mt-4"><ErrorAlert message={editing ? error : null} /></div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={ghost} onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
          <button type="button" onClick={save} disabled={busy} data-testid="faq-save"
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-500 disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        </div>
      </Modal>

      <ConfirmModal isOpen={!!deleting} onClose={() => !busy && setDeleting(null)} loading={busy}
        title="Delete this question?" confirmText="Delete"
        message={deleting && <>“{deleting.question_en}” will be removed from the home page.</>}
        onConfirm={async () => { if (await run(() => siteFaqApi.remove(deleting.id), "Question deleted.")) setDeleting(null); }} />
    </div>
  );
}
