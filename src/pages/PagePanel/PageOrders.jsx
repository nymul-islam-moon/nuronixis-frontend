import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/Layout";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import {
  fetchAllOrders,
  approveOrder,
  cancelOrder,
  markPaymentCorrection,
  flagCustomer,
} from "../../api";
import FlagCustomerModal from "../../components/FlagCustomerModal";
import { useOrderSheet } from "../../hooks/useOrderSheet";
import OrderSheetBar from "./OrderSheetBar";
import { ConfirmActionModal, OrderCard, OrderDetail, TABS, inTab, matchesSearch, useIsDesktop } from "./PageOrdersParts";

// An order (group) is in a tab when any of its sections has that status — the
// same rule the server uses for ?status=.

// Matches Tailwind's `lg` breakpoint: details sit beside the list at this width
// and open full-screen below it.

export default function PageOrders() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const [tab, setTab] = useState("awaiting_admin_review");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [disconnectAsk, setDisconnectAsk] = useState(false);
  const [clearAsk, setClearAsk] = useState(false);
  const [wrongPaymentTarget, setWrongPaymentTarget] = useState(null);
  const [flagTarget, setFlagTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);
  const isDesktop = useIsDesktop();
  const sheet = useOrderSheet();
  const [params, setParams] = useSearchParams();

  // Back from Google's consent screen: say how it went, then clean the address bar.
  const googleResult = params.get("google");
  useEffect(() => {
    if (!googleResult) return;
    setBanner(googleResult === "connected"
      ? { type: "success", text: "Google Sheet connected. Your orders move to it every day at the export time." }
      : { type: "error", text: "Google Sheet was not connected. Please try again and allow access to Google Sheets." });
    setParams({}, { replace: true });
  }, [googleResult, setParams]);

  async function onFetchFromSheet() {
    try {
      const r = await sheet.fetchBack();
      const problem = r.removed_products?.length || r.skipped_rows;
      setBanner({ type: r.orders && !problem ? "success" : "warn", text: r.message });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    }
  }

  async function onClearConfirmed() {
    try {
      const r = await sheet.clearConfirmed();
      setBanner({ type: "success", text: r.message });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    }
  }

  async function onDisconnectSheet() {
    await sheet.disconnect();
    setBanner({ type: "success", text: "Google Sheet disconnected. The spreadsheet stays in your Google Drive." });
  }

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["page-orders", "all"],
    queryFn: () => fetchAllOrders("all"),
    refetchInterval: 30_000,
  });
  const groups = useMemo(() => data || [], [data]);

  // Rerender every minute so the Meta window countdown ticks visibly.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.value, groups.filter((g) => inTab(g, t.value)).length])),
    [groups],
  );

  const visible = useMemo(() => {
    const list = groups.filter((g) => inTab(g, tab) && matchesSearch(g, search.trim()));
    // Needs review: the order whose Messenger window closes first comes first.
    if (tab === "awaiting_admin_review") {
      const left = (g) => g.messaging_window_remaining_seconds ?? Infinity;
      return [...list].sort((a, b) => left(a) - left(b));
    }
    return [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [groups, tab, search]);

  const selected = visible.find((g) => g.id === selectedId) || null;
  // On wide screens always show an order; on phones the list stays until one is tapped.
  const shown = selected || visible[0] || null;

  function select(g) {
    setSelectedId(g.id);
    setMobileOpen(true);
  }

  async function onApprove(sec) {
    setBusyId(sec.id);
    try {
      const res = await approveOrder(sec.id);
      setBanner({
        type: res.notified ? "success" : "warn",
        text: res.notified
          ? "Order approved — customer notified."
          : "Order approved. The Messenger window is closed, so the customer was not messaged.",
      });
      qc.invalidateQueries({ queryKey: ["page-orders"] });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    } finally {
      setBusyId(null);
    }
  }

  async function onCancelConfirmed(secId) {
    const res = await cancelOrder(secId);
    setBanner({
      type: res.notified ? "success" : "warn",
      text: res.notified
        ? "Order cancelled — customer notified. Its stock went back."
        : "Order cancelled and its stock went back. The Messenger window is closed, so the customer was not messaged.",
    });
    qc.invalidateQueries({ queryKey: ["page-orders"] });
  }

  async function onMarkPaymentCorrection(group) {
    // Server accepts any section id in the group — pick the first that's
    // still correctable.
    const target = (group.sections || []).find(
      (s) => s.status === "awaiting_admin_review" || s.status === "awaiting_payment_correction",
    );
    if (!target) return;
    const res = await markPaymentCorrection(target.id);
    if (res?.meta_window_closed) {
      setBanner({ type: "warn", text: res.message });
      return;
    }
    setBanner({
      type: res.notified ? "success" : "warn",
      text: res.notified
        ? "Customer notified — waiting for corrected payment info."
        : "Payment correction requested but Meta window is closed; customer was not notified.",
    });
    qc.invalidateQueries({ queryKey: ["page-orders"] });
  }

  const detailProps = {
    busyId,
    onBack: () => setMobileOpen(false),
    onApprove,
    onCancel: (sec) => setCancelTarget({ group: shown, section: sec }),
    onWrongPayment: () => setWrongPaymentTarget(shown),
    onFlag: () => setFlagTarget(shown),
  };

  return (
    <Layout>
      <div className="mx-auto max-w-7xl space-y-5 pb-12">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Orders</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Approve or cancel orders while Messenger still lets you reply (24 hours). Every order moves to your Google Sheet at the daily export.
            </p>
          </div>
          <button
            onClick={() => refetch()}
            aria-label="Refresh"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:px-4 sm:py-2"
          >
            <svg className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        <OrderSheetBar sheet={sheet.sheet} busy={sheet.busy} onConnect={() => sheet.connect().catch((e) => setBanner({ type: "error", text: e.message }))}
          onDisconnect={() => setDisconnectAsk(true)} onFetch={onFetchFromSheet} onClear={() => setClearAsk(true)} />

        {banner && (
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs font-bold ${
              banner.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50"
                : banner.type === "warn"
                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50"
            }`}
          >
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="rounded-lg px-2 py-0.5 text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800" aria-label="Dismiss">✕</button>
          </div>
        )}

        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-2" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.value}
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => { setTab(t.value); setSelectedId(null); }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors ${
                  tab === t.value
                    ? "bg-brand-600 text-white shadow-md shadow-brand-600/20"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {t.label}
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === t.value ? "bg-white/20" : "bg-slate-100 dark:bg-slate-800"}`}>
                  {counts[t.value] ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(320px,380px),1fr]">
          <div className="space-y-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order code, name or phone"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
            {isLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />)}
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center dark:border-slate-800">
                <span className="block text-3xl">📥</span>
                <p className="mt-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                  {search ? "No orders match your search." : "No orders here."}
                </p>
              </div>
            ) : (
              <div className="space-y-3 lg:max-h-[calc(100vh-16rem)] lg:overflow-y-auto lg:pr-1">
                {visible.map((g) => (
                  <OrderCard key={g.id} group={g} active={isDesktop && shown?.id === g.id} onSelect={() => select(g)} />
                ))}
              </div>
            )}
          </div>

          {/* Desktop: details beside the list */}
          {isDesktop && (
          <div>
            <div className="sticky top-24 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
              {shown ? (
                <OrderDetail key={shown.id} group={shown} {...detailProps} />
              ) : (
                <div className="py-24 text-center text-xs font-bold text-slate-400">Select an order to see its details.</div>
              )}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Phone / tablet: details open full-screen */}
      {!isDesktop && mobileOpen && selected && (
        <div className="fixed inset-0 z-[100000] overflow-y-auto bg-white dark:bg-slate-900">
          <OrderDetail key={selected.id} group={selected} {...detailProps} />
        </div>
      )}

      {cancelTarget && (
        <ConfirmActionModal
          title="Cancel this part of the order?"
          description={`The ${cancelTarget.section.section === "preorder" ? "pre-order" : "ready-to-ship"} part of order ${cancelTarget.group.order_code || String(cancelTarget.group.id).slice(0, 8)} is cancelled and its stock goes back. The customer is told if Messenger still allows it. It moves to the Cancelled tab of your Google Sheet at the daily export.`}
          confirmLabel="Cancel order"
          tone="danger"
          onClose={() => setCancelTarget(null)}
          onConfirm={() => onCancelConfirmed(cancelTarget.section.id)}
        />
      )}
      {clearAsk && (
        <ConfirmActionModal
          title="Clear confirmed orders from your sheet?"
          description="Every row in the Confirmed tab of your Google Sheet is removed. Unconfirmed, Preorders and Cancelled stay. This cannot be undone here (Google Sheets keeps a version history)."
          confirmLabel="Clear confirmed"
          tone="danger"
          onClose={() => setClearAsk(false)}
          onConfirm={onClearConfirmed}
        />
      )}
      {disconnectAsk && (
        <ConfirmActionModal
          title="Disconnect Google Sheet?"
          description="Orders stop moving to your sheet. The spreadsheet stays in your Google Drive. Without a sheet, orders are deleted after a few days."
          confirmLabel="Disconnect"
          tone="danger"
          onClose={() => setDisconnectAsk(false)}
          onConfirm={onDisconnectSheet}
        />
      )}
      <FlagCustomerModal
        isOpen={!!flagTarget}
        customerName={flagTarget?.customer_name}
        onClose={() => setFlagTarget(null)}
        onConfirm={async ({ days, note }) => {
          // Any section of the order identifies the customer; the server copies the details from it.
          await flagCustomer({ orderId: flagTarget.sections[0].id, days, note });
          setBanner({ type: "success", text: `Customer flagged for ${days} day${days === 1 ? "" : "s"}. The bot will not reply to them. See Flagged customers.` });
        }}
      />
      {wrongPaymentTarget && (
        <ConfirmActionModal
          title="Ask customer to resubmit payment?"
          description={`We'll message ${wrongPaymentTarget.customer_name || "the customer"} the payment form again. The order moves to Payment fix, and the payment details update when the customer resubmits within 24 hours.`}
          confirmLabel="Send"
          tone="warning"
          onClose={() => setWrongPaymentTarget(null)}
          onConfirm={() => onMarkPaymentCorrection(wrongPaymentTarget)}
        />
      )}
    </Layout>
  );
}
