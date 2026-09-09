import { useState } from "react";
import { applyTopup } from "../api";

/**
 * Admin mid-period top-up.
 *
 * This is the Day-22 case: the plan still has days left but the message
 * balance ran out, the owner paid over the phone, and the admin credits it
 * here. Deliberately has no date field — a top-up buys quantity, never time,
 * so the plan's end date is untouched.
 */
export default function TopupModal({ pageId, pageName, account, onClose, onDone }) {
  const [messages, setMessages] = useState("");
  const [slots, setSlots] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const msgN = parseInt(messages, 10) || 0;
  const slotN = parseInt(slots, 10) || 0;
  const canSubmit = !busy && (msgN > 0 || slotN > 0);

  async function submit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const result = await applyTopup(pageId, {
        messages: msgN,
        product_slots: slotN,
        note: note.trim() || null,
      });
      onDone?.(result);
      onClose?.();
    } catch (err) {
      setError(err.message || "Top-up failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white">Top up subscription</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {pageName || pageId}
          </p>
        </div>

        <form onSubmit={submit} className="px-5 py-4 space-y-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs text-slate-600 dark:text-slate-400">
            Adds to the current plan only. The expiry date stays as it is —
            a top-up buys messages, not extra days.
          </div>

          {account && (
            <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>Messages now: <b className="text-slate-900 dark:text-white">{account.messages_remaining ?? 0}</b></span>
              <span>
                Slots: <b className="text-slate-900 dark:text-white">
                  {(account.product_slots_purchased ?? 0) - (account.product_slots_used ?? 0)}
                </b> free
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Add messages</span>
              <input
                type="number" min="0" value={messages}
                onChange={(e) => setMessages(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Add product slots</span>
              <input
                type="number" min="0" value={slots}
                onChange={(e) => setSlots(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Note (optional)</span>
            <input
              type="text" value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. bKash payment 2,000 BDT"
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </label>

          {error && (
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button" onClick={onClose} disabled={busy}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={!canSubmit}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? "Applying…" : "Apply top-up"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
