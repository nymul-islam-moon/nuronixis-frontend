import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import {
  fetchRetentionSettings,
  updateRetentionSettings,
  fetchRetentionPreview,
} from "../../api";
import { QK } from "../../lib/queryKeys";
import { useAuthGuard } from "../../hooks/useAuthGuard";

/**
 * Retention settings.
 *
 * Two groups:
 *   1. Subscription grace — how long a lapsed page's data survives.
 *   2. Order retention — per-status windows for the nightly order sweep.
 *      Timers here derive from admin config only, not from any business-profile
 *      value the page owner can raise; owners would set retention to infinity
 *      if given the knob.
 *
 * Both cron sweeps re-read every value on each pass, so a change takes effect
 * on the next nightly run for every page.
 */

const FIELDS = [
  { key: "grace_period_days",              label: "Subscription grace (days after plan ends)",  group: "subscription" },
  { key: "default_retention_delivery_days", label: "Default delivery days for retention",       group: "orders" },
  { key: "order_pending_review_days",       label: "Pending review window (days)",              group: "orders" },
  { key: "order_retention_buffer_days",     label: "Delivery buffer added after delivery (days)", group: "orders" },
  { key: "order_cancelled_retention_days",  label: "Cancelled / rejected orders kept (days)",   group: "orders" },
];

export default function AdminRetentionSettings() {
  const qc = useQueryClient();
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const q = useQuery({ queryKey: QK.ADMIN_RETENTION, queryFn: fetchRetentionSettings });
  useAuthGuard(q.error);
  const preview = useQuery({
    queryKey: [...QK.ADMIN_RETENTION, "preview"],
    queryFn: fetchRetentionPreview,
  });

  useEffect(() => {
    if (q.data) {
      const seeded = {};
      FIELDS.forEach(({ key }) => {
        seeded[key] = q.data[key] != null ? String(q.data[key]) : "";
      });
      setValues(seeded);
    }
  }, [q.data]);

  function set(key, v) {
    setValues((prev) => ({ ...prev, [key]: v }));
    setSaved(false);
  }

  const dirtyPatch = {};
  FIELDS.forEach(({ key }) => {
    const raw = values[key];
    if (raw === "" || raw === undefined) return;
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 365) return;
    if (parsed !== q.data?.[key]) dirtyPatch[key] = parsed;
  });
  const dirty = Object.keys(dirtyPatch).length > 0;

  const invalid = FIELDS.some(({ key }) => {
    const raw = values[key];
    if (raw === "" || raw === undefined) return false;
    const parsed = parseInt(raw, 10);
    return !(Number.isFinite(parsed) && parsed >= 0 && parsed <= 365);
  });

  async function save(e) {
    e.preventDefault();
    if (!dirty || invalid) return;
    setBusy(true); setError(null); setSaved(false);
    try {
      await updateRetentionSettings(dirtyPatch);
      await qc.invalidateQueries({ queryKey: QK.ADMIN_RETENTION });
      await qc.invalidateQueries({ queryKey: [...QK.ADMIN_RETENTION, "preview"] });
      setSaved(true);
    } catch (err) {
      setError(err.message || "Failed to save.");
    } finally {
      setBusy(false);
    }
  }

  const previewTotal = preview.data
    ? (preview.data.pending || 0) + (preview.data.confirmed || 0)
      + (preview.data.cancelled || 0) + (preview.data.rejected || 0)
    : null;

  const groupFields = (g) => FIELDS.filter((f) => f.group === g);

  return (
    <Layout>
      <div className="mx-auto max-w-2xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Retention Settings</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Subscription grace + per-status order retention. All timers admin-only.
          </p>
        </div>

        <form
          onSubmit={save}
          className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.02] p-6 space-y-6"
        >
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <b>These sweeps hard-delete data.</b> The nightly cron re-reads every
            value on each run, so a change here takes effect on the next pass for
            every page. Owners cannot see or edit these numbers.
          </div>

          {/* Subscription grace */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Subscription</h2>
            {groupFields("subscription").map((f) => (
              <Field key={f.key} f={f} values={values} set={set} />
            ))}
          </div>

          {/* Order retention */}
          <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Order retention</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Timers: <span className="font-mono">Confirmed = reviewed_at + delivery_days + buffer</span> ·
              <span className="font-mono"> Pending = created_at + pending_review + delivery_days + buffer</span> ·
              <span className="font-mono"> Cancelled/Rejected = timestamp + cancelled_days</span>.
              Delivery-days baseline is per-page (defaults to the value below when no admin override is set on that page).
            </p>
            {groupFields("orders").map((f) => (
              <Field key={f.key} f={f} values={values} set={set} />
            ))}

            {preview.data && (
              <div className="mt-2 rounded-xl bg-gray-100 dark:bg-white/[0.03] border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                Next sweep would delete <b className="text-gray-900 dark:text-white">{previewTotal}</b> orders —
                pending {preview.data.pending || 0}, confirmed {preview.data.confirmed || 0},
                cancelled {preview.data.cancelled || 0}, rejected {preview.data.rejected || 0}.
              </div>
            )}
          </div>

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {saved && <p className="text-sm text-emerald-600 dark:text-emerald-400">Saved.</p>}

          <button
            type="submit"
            disabled={!dirty || invalid || busy}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </form>
      </div>
    </Layout>
  );
}

function Field({ f, values, set }) {
  const raw = values[f.key] ?? "";
  const parsed = raw === "" ? NaN : parseInt(raw, 10);
  const bad = raw !== "" && !(Number.isFinite(parsed) && parsed >= 0 && parsed <= 365);
  return (
    <label className="block">
      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{f.label}</span>
      <input
        type="number" min="0" max="365"
        value={raw}
        onChange={(e) => set(f.key, e.target.value)}
        className="mt-1 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-800 dark:text-white/90"
      />
      {bad && (
        <span className="text-xs text-rose-600 dark:text-rose-400">Enter a number between 0 and 365.</span>
      )}
    </label>
  );
}
