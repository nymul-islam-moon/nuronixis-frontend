import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import SubscriptionHistory from "../../components/SubscriptionHistory";
import TopupModal from "../../components/TopupModal";
import {
  fetchAllPageSubscriptions,
  fetchPageSubscriptionHistory,
  fetchExpiringSoon,
  setDeletePermission,
} from "../../api";
import { QK } from "../../lib/queryKeys";
import { useAuthGuard } from "../../hooks/useAuthGuard";

/**
 * Admin subscription history — the same component the page owner sees, with a
 * page picker on top plus the two admin actions that belong next to it
 * (mid-period top-up, owner delete-permission toggle) and the expiring-soon
 * call list.
 */
export default function AdminSubscriptionHistory() {
  const qc = useQueryClient();
  const [pageId, setPageId] = useState("");
  const [showTopup, setShowTopup] = useState(false);
  const [toggleBusy, setToggleBusy] = useState(false);

  const pagesQ = useQuery({
    queryKey: QK.ADMIN_SUBSCRIPTIONS,
    queryFn: fetchAllPageSubscriptions,
  });
  const historyQ = useQuery({
    queryKey: QK.ADMIN_SUB_HISTORY(pageId),
    queryFn: () => fetchPageSubscriptionHistory(pageId),
    enabled: !!pageId,
  });
  const expiringQ = useQuery({
    queryKey: QK.ADMIN_EXPIRING(7),
    queryFn: () => fetchExpiringSoon(7),
  });
  useAuthGuard(pagesQ.error, historyQ.error);

  const rows = pagesQ.data || [];
  const selected = rows.find((r) => String(r.page_id) === String(pageId));

  async function toggleDelete() {
    if (!selected) return;
    setToggleBusy(true);
    try {
      await setDeletePermission(pageId, !selected.delete_button_enabled);
      await qc.invalidateQueries({ queryKey: QK.ADMIN_SUBSCRIPTIONS });
    } finally {
      setToggleBusy(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Subscription History</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pick a page to see every plan it has bought and the top-ups applied within each plan.
          </p>
        </div>

        {/* Expiring soon — the admin's call list */}
        {(expiringQ.data?.length ?? 0) > 0 && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <h2 className="text-sm font-bold text-amber-700 dark:text-amber-300 mb-2">
              Expiring within 7 days — call these owners
            </h2>
            <div className="space-y-1">
              {expiringQ.data.map((r) => (
                <button
                  key={r.page_id}
                  onClick={() => setPageId(String(r.page_id))}
                  className="w-full flex items-center gap-3 text-left text-sm text-amber-800 dark:text-amber-200 hover:underline"
                >
                  <span className="flex-1 truncate">{r.page_name || r.page_id}</span>
                  <span className="text-xs">{r.pack_name || r.pack_code || "—"}</span>
                  <span className="text-xs font-semibold w-24 text-right">
                    {r.days_remaining} day(s) left
                  </span>
                  <span className="text-xs w-24 text-right">{r.messages_remaining ?? 0} msg</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Page picker + admin actions */}
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.02] p-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex-1 block">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Page</span>
              <select
                value={pageId}
                onChange={(e) => setPageId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-800 dark:text-white/90"
              >
                <option value="">Select a page…</option>
                {rows.map((r) => (
                  <option key={r.page_id} value={r.page_id}>
                    {r.page_name || r.page_username || r.page_id}
                    {r.bundle_pack_name ? ` — ${r.bundle_pack_name}` : ""}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={!pageId}
              onClick={() => setShowTopup(true)}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              Top up
            </button>

            <button
              type="button"
              disabled={!pageId || toggleBusy}
              onClick={toggleDelete}
              className={`px-4 py-2 rounded-lg text-sm font-semibold border disabled:opacity-40 ${
                selected?.delete_button_enabled
                  ? "border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5"
              }`}
            >
              {selected?.delete_button_enabled ? "Disable delete" : "Enable delete"}
            </button>
          </div>

          {selected?.delete_button_enabled && (
            <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">
              This owner can currently hard-delete their products. Turn it back off once they are done.
            </p>
          )}
        </div>

        {/* History */}
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.02] p-4">
          {!pageId ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-6">
              Select a page to view its subscription history.
            </p>
          ) : (
            <SubscriptionHistory
              data={historyQ.data}
              isLoading={historyQ.isLoading}
              isError={historyQ.isError}
              emptyLabel="This page has no subscription history yet."
            />
          )}
        </div>
      </div>

      {showTopup && pageId && (
        <TopupModal
          pageId={pageId}
          pageName={selected?.page_name || selected?.page_username}
          account={selected}
          onClose={() => setShowTopup(false)}
          onDone={() => {
            qc.invalidateQueries({ queryKey: QK.ADMIN_SUB_HISTORY(pageId) });
            qc.invalidateQueries({ queryKey: QK.ADMIN_SUBSCRIPTIONS });
            qc.invalidateQueries({ queryKey: QK.ADMIN_EXPIRING(7) });
          }}
        />
      )}
    </Layout>
  );
}
