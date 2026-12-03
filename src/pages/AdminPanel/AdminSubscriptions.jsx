import { useState } from "react";
import Layout from "../../components/Layout";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import ViewModal from "../../components/ViewModal";
import KebabMenu from "../../components/KebabMenu";
import DataTable from "../../components/DataTable";
import { fetchList, sweepSubscriptionLifecycle } from "../../api";
import { useServerTable } from "../../hooks/useServerTable";
import { ConfirmModal } from "../../components/Modal";
import { logInfo, logError } from "../../logger";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
function fmtN(v) { return (v ?? 0).toLocaleString("en-BD"); }

const STATE_COLORS = {
  active:  "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  halted:  "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  grace:   "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  inactive:"bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
};

function StateChip({ state }) {
  const cls = STATE_COLORS[state] || STATE_COLORS.inactive;
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${cls}`}>
      {state?.replaceAll("_", " ") || "—"}
    </span>
  );
}

export default function AdminSubscriptions() {
  const table = useServerTable({
    name: "admin-subscriptions",
    fetcher: (params, opts) => fetchList("/api/admin/pages/subscriptions", params, opts),
    defaults: { sort: "created_at", order: "desc", filters: { state: "" } },
  });
  const filter = table.filters.state || "all";
  const counts = table.meta.counts || {};
  const [assignPageId, setAssignPageId] = useState(null);
  const [assignPageName, setAssignPageName] = useState("");
  const [view, setView] = useState(null);
  const [sweeping, setSweeping] = useState(false);
  const [sweepResult, setSweepResult] = useState(null);
  const [sweepError, setSweepError] = useState(null);
  const [sweepConfirm, setSweepConfirm] = useState(false);

  async function handleSweep() {
    setSweepConfirm(false);
    setSweeping(true);
    setSweepError(null);
    setSweepResult(null);
    logInfo("[ADMIN SUBS] Manual lifecycle sweep triggered");
    try {
      const res = await sweepSubscriptionLifecycle();
      setSweepResult(res);
      logInfo("[ADMIN SUBS] Sweep complete", res);
      table.refresh();
    } catch (err) {
      setSweepError(err.message);
      logError("[ADMIN SUBS] Sweep failed", { error: err.message });
    } finally {
      setSweeping(false);
    }
  }

  const columns = [
    { key: "page", header: "Page", sort: "page_name", firstOrder: "asc", render: (it) => (
      <div>
        <div className="font-medium text-gray-800 dark:text-white/90">
          {it.page_name || it.page_username || <span className="italic text-gray-400">(unnamed)</span>}
        </div>
        <div className="text-xs text-gray-400 font-mono">{it.page_id.slice(0, 8)}</div>
      </div>
    ) },
    { key: "state", header: "State", render: (it) => <StateChip state={it.subscription_state} /> },
    { key: "messages", header: "Messages", sort: "messages_remaining", render: (it) => <span className="text-gray-700 dark:text-gray-300">{fmtN(it.messages_remaining)}</span> },
    { key: "paid", header: "Server paid until", sort: "server_paid_until", render: (it) => <span className="text-gray-500 dark:text-gray-400">{fmtDate(it.server_paid_until)}</span> },
    { key: "actions", header: "", className: "text-right", render: (it) => (
      <KebabMenu items={[
        { label: "View", onClick: () => setView(it) },
        { label: "Assign / change plan", onClick: () => {
          setAssignPageId(it.page_id);
          setAssignPageName(it.page_name || it.page_username || "");
        } },
      ]} />
    ) },
  ];

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Subscriptions</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Every page's current BundlePack, subscription state, and lifecycle countdown. 
            </p>
          </div>
          <button
            onClick={() => setSweepConfirm(true)}
            disabled={sweeping}
            className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {sweeping ? "Sweeping…" : "Lifecycle sweep now"}
          </button>
        </div>

        {sweepResult && (
          <div className="rounded-xl border border-green-200 bg-green-50 dark:border-green-500/30 dark:bg-green-500/10 p-4 text-sm text-green-800 dark:text-green-300">
            <p className="font-medium mb-1">Sweep complete.</p>
            <p>Scanned {sweepResult.scanned} account(s). Transitions: {Object.keys(sweepResult.transitions).length === 0 ? "none" : JSON.stringify(sweepResult.transitions)}. Deleted pages: {sweepResult.deleted_pages?.length ?? 0}. Grace window: {sweepResult.grace_window_days} day(s).</p>
          </div>
        )}
        {sweepError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            Sweep failed: {sweepError}
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            ["all", "All"], ["active", "Active"], ["halted", "Halted"],
            ["grace", "Grace"], ["inactive", "Inactive"],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => table.setFilter("state", k === "all" ? "" : k)}
              className={[
                "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium border transition",
                filter === k
                  ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.02]",
              ].join(" ")}
            >
              {label}
              <span className="text-xs text-gray-400">{counts[k] ?? 0}</span>
            </button>
          ))}
        </div>

        <DataTable
          table={table} columns={columns} title="Pages" searchPlaceholder="Search page or username…"
          rowKey={(it) => it.page_id} empty={{ title: "No pages match this filter." }}
        />
      </div>

      {view && (
        <ViewModal
          title={view.page_name || view.page_username || "(unnamed)"}
          subtitle={view.page_id}
          onClose={() => setView(null)}
          fields={[
            { label: "State", value: <StateChip state={view.subscription_state} /> },
            { label: "Bundle pack", value: view.bundle_pack_name && `${view.bundle_pack_name} (${view.bundle_pack_code})` },
            { label: "Messages left", value: fmtN(view.messages_remaining) },
            { label: "Product slots", value: `${fmtN(view.product_slots_remaining)} / ${fmtN(view.product_slots_purchased)}` },
            { label: "Server paid until", value: fmtDate(view.server_paid_until) },
            { label: "Grace", value: view.subscription_state === "grace" && view.grace_days_remaining != null
                ? `${view.grace_days_remaining} day${view.grace_days_remaining === 1 ? "" : "s"} left` : null },
          ]}
        />
      )}

      {assignPageId && (
        <AssignSubscriptionModal
          pageId={assignPageId}
          pageName={assignPageName}
          onClose={() => setAssignPageId(null)}
          onSuccess={() => {
            table.refresh();
          }}
        />
      )}
      <ConfirmModal
        isOpen={sweepConfirm}
        onClose={() => setSweepConfirm(false)}
        onConfirm={handleSweep}
        tone="warning"
        title="Run Lifecycle Sweep"
        subtitle="Pages past their grace period are deleted"
        confirmText="Run Sweep"
        message="Run the subscription lifecycle sweep now? This moves ACTIVE/HALTED pages to GRACE and hard-deletes pages whose grace period has ended, based on server_paid_until."
      />
    </Layout>
  );
}
