import { useState } from "react";
import { Modal, ModalHeader, ModalFooter } from "./Modal";
import { ErrorAlert } from "./Alert";

const PRESETS = [7, 30, 90];
const inputCls =
  "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500";

// Flag a customer as a fake-order creator: the bot stops replying to them on this Page
// for the chosen days and the owner answers by hand in the Messenger inbox.
export default function FlagCustomerModal({ isOpen, customerName, onClose, onConfirm }) {
  const [preset, setPreset] = useState(7);
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const days = preset === "custom" ? Number(custom) : preset;
  const valid = Number.isInteger(days) && days >= 1 && days <= 365;

  async function submit() {
    setBusy(true); setErr(null);
    try {
      await onConfirm({ days, note: note.trim() });
      onClose();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={busy ? () => {} : onClose} size="md">
      <ModalHeader title="Flag this customer" onClose={onClose} />
      <div className="space-y-4 text-sm" data-testid="flag-modal">
        <p className="text-slate-600 dark:text-slate-300">
          {customerName ? <b>{customerName}</b> : "This customer"} will get <b>no automatic replies</b> on this Page
          for {valid ? <b>{days} day{days === 1 ? "" : "s"}</b> : "the days you choose"}. You answer them yourself in the Page inbox.
          The same phone number on a new Facebook profile is blocked too. Other Pages are not affected, and you can
          remove the flag at any time.
        </p>
        <div>
          <p className="mb-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">For how long</p>
          <div className="flex flex-wrap gap-2">
            {[...PRESETS, "custom"].map((p) => (
              <button
                key={p} type="button" data-testid={`flag-days-${p}`}
                onClick={() => setPreset(p)}
                className={`h-9 rounded-xl px-3.5 text-xs font-extrabold ${
                  preset === p ? "bg-brand-600 text-white" : "border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {p === "custom" ? "Other" : `${p} days`}
              </button>
            ))}
          </div>
          {preset === "custom" && (
            <input
              data-testid="flag-days-input" type="number" min="1" max="365" inputMode="numeric"
              className={`${inputCls} mt-2`} placeholder="Number of days (1–365)" value={custom}
              onChange={(e) => setCustom(e.target.value)} autoFocus
            />
          )}
        </div>
        <label className="block">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Note for yourself (optional)</span>
          <input data-testid="flag-note" className={`${inputCls} mt-1`} maxLength={200} value={note}
            onChange={(e) => setNote(e.target.value)} placeholder="e.g. fake transaction ID" />
        </label>
        <ErrorAlert message={err} />
      </div>
      <ModalFooter>
        <button type="button" onClick={onClose} disabled={busy}
          className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
          Cancel
        </button>
        <button type="button" data-testid="flag-confirm" onClick={submit} disabled={busy || !valid}
          className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-extrabold text-white shadow-md shadow-rose-600/20 hover:bg-rose-500 disabled:opacity-50">
          {busy ? "Flagging…" : "Flag customer"}
        </button>
      </ModalFooter>
    </Modal>
  );
}
