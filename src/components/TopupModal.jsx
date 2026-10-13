import { useState, useEffect, useRef } from "react";
import { applyTopup, fetchTopupCostPreview } from "../api";

function fmtBdt(v) {
  return v == null ? "—" : `৳${Number(v).toLocaleString("en-BD", { minimumFractionDigits: 2 })}`;
}

/**
 * Admin mid-period top-up.
 *
 * This is the Day-22 case: the plan still has days left but the message
 * balance ran out, the owner paid over the phone, and the admin credits it
 * here. Deliberately has no date field — a top-up buys quantity, never time,
 * so the plan's end date is untouched.
 *
 * Messages only — never product slots (subscription/server capacity
 * redesign). A page's product footprint is fixed for the whole cycle the
 * moment a plan is assigned; the storage-capacity gate and the worker-
 * slot-per-plan-tier gate both depend on that staying true, so growing it
 * mid-cycle isn't offered here. An owner who's used less than their plan's
 * product allocation already gets bonus messages for the difference at
 * assignment time — more product slots than that means a new subscription.
 *
 * Cost is never guessed: as the admin types a quantity, the real cost
 * (real worst-case LLM cost for messages) is fetched live from the same
 * rate the BundlePack profit calculator uses.
 */
export default function TopupModal({ pageId, pageName, account, onClose, onDone }) {
  const [messages, setMessages] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [margin, setMargin] = useState(70); // % — slider, 0-99

  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const debounceRef = useRef(null);

  const msgN = parseInt(messages, 10) || 0;
  const canSubmit = !busy && msgN > 0;

  // Same reverse-solve as the BundlePack calculator: price = cost / (1 - margin%).
  // Recomputed client-side from the real cost the backend already returned,
  // so dragging the slider is instant — no extra request per tick.
  const totalCost = preview?.total_cost_bdt ?? 0;
  const suggestedPrice = totalCost > 0 ? Math.ceil(totalCost / (1 - margin / 100)) : 0;

  useEffect(() => {
    if (msgN === 0) {
      setPreview(null);
      return;
    }
    setPreviewLoading(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchTopupCostPreview(pageId, { messages: msgN })
        .then(setPreview)
        .catch(() => setPreview(null))
        .finally(() => setPreviewLoading(false));
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [pageId, msgN]);

  async function submit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const result = await applyTopup(pageId, {
        messages: msgN,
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
    <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white">Top up messages</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {pageName || pageId}
          </p>
        </div>

        <form onSubmit={submit} className="px-5 py-4 space-y-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs text-slate-600 dark:text-slate-400">
            Adds to the current plan only. The expiry date stays as it is — a top-up buys
            messages, not extra days. Product slots can't be topped up — if this page
            needs more product uploads, assign a new subscription instead.
          </div>

          {account && (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Messages now: <b className="text-slate-900 dark:text-white">{account.messages_remaining ?? 0}</b>
            </div>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Add messages</span>
            <input
              type="number" min="0" value={messages}
              onChange={(e) => setMessages(e.target.value)}
              placeholder="0"
              autoFocus
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </label>

          {/* Live, real cost — same rate as the BundlePack calculator, no guessing */}
          {(previewLoading || preview) && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 space-y-2">
              {previewLoading && !preview ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Calculating cost…</p>
              ) : (
                <>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Real cost ({msgN} messages)</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{fmtBdt(totalCost)}</span>
                  </div>

                  <div className="pt-1">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="topup-margin" className="text-xs text-slate-500 dark:text-slate-400">
                        Margin
                      </label>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{margin}%</span>
                    </div>
                    <input
                      id="topup-margin"
                      type="range" min="0" max="99" step="1"
                      value={margin}
                      onChange={(e) => setMargin(Number(e.target.value))}
                      disabled={totalCost === 0}
                      className="w-full h-1.5 rounded-full accent-indigo-600 disabled:opacity-40"
                    />
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Suggested price</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{fmtBdt(suggestedPrice)}</span>
                  </div>
                </>
              )}
            </div>
          )}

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
