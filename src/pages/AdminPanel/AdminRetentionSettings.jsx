import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { fetchRetentionSettings, updateRetentionSettings } from "../../api";
import { QK } from "../../lib/queryKeys";
import { useAuthGuard } from "../../hooks/useAuthGuard";

/**
 * Data-retention window.
 *
 * When a page's plan ends the bot goes silent, but its data is kept for this
 * many days so the owner can still be talked into buying a new plan. The
 * nightly sweep re-reads this value on every run and hard-deletes anything
 * past the window, so a change here applies to every page immediately.
 */
export default function AdminRetentionSettings() {
  const qc = useQueryClient();
  const [days, setDays] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const q = useQuery({
    queryKey: QK.ADMIN_RETENTION,
    queryFn: fetchRetentionSettings,
  });
  useAuthGuard(q.error);

  useEffect(() => {
    if (q.data?.grace_period_days != null) setDays(String(q.data.grace_period_days));
  }, [q.data]);

  const parsed = parseInt(days, 10);
  const valid = Number.isFinite(parsed) && parsed >= 0 && parsed <= 365;
  const dirty = valid && parsed !== q.data?.grace_period_days;

  async function save(e) {
    e.preventDefault();
    if (!dirty) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await updateRetentionSettings(parsed);
      await qc.invalidateQueries({ queryKey: QK.ADMIN_RETENTION });
      setSaved(true);
    } catch (err) {
      setError(err.message || "Failed to save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-2xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Data Retention</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            How long a lapsed page's data is kept before it is permanently deleted.
          </p>
        </div>

        <form
          onSubmit={save}
          className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.02] p-6 space-y-5"
        >
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <b>This deletes customer data permanently.</b> Once a page's plan has
            been over for this many days, the nightly sweep wipes its products,
            orders and conversations. There is no undo.
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              Retention window (days after the plan ends)
            </span>
            <input
              type="number" min="0" max="365"
              value={days}
              onChange={(e) => { setDays(e.target.value); setSaved(false); }}
              className="mt-1 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-800 dark:text-white/90"
            />
            {!valid && days !== "" && (
              <span className="text-xs text-rose-600 dark:text-rose-400">Enter a number between 0 and 365.</span>
            )}
          </label>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            The sweep runs once a day and re-reads this value each time, so a
            change takes effect on the next run for every page.
          </p>

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {saved && <p className="text-sm text-emerald-600 dark:text-emerald-400">Saved.</p>}

          <button
            type="submit"
            disabled={!dirty || busy}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
