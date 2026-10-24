import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import Layout from "../../components/Layout";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import {
  fetchAllOrders,
  approveOrder,
  deleteOrder,
  markPaymentCorrection,
  flagCustomer,
} from "../../api";
import FlagCustomerModal from "../../components/FlagCustomerModal";

// An order (group) is in a tab when any of its sections has that status — the
// same rule the server uses for ?status=.
const TABS = [
  { value: "awaiting_admin_review", label: "Needs review" },
  { value: "awaiting_payment_correction", label: "Payment fix" },
  { value: "preorder", label: "Pre-order" },
  { value: "confirmed", label: "Confirmed" },
  { value: "all", label: "All" },
];

const STATUS_LABEL = {
  awaiting_admin_review: "Needs review",
  awaiting_payment_correction: "Payment fix",
  preorder: "Pre-order",
  confirmed: "Confirmed",
};

const STATUS_BADGE = {
  awaiting_admin_review: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
  awaiting_payment_correction: "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 border-orange-200 dark:border-orange-800/50",
  preorder: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50",
  confirmed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
};

function formatGroupAddress(g) {
  return [g.street_address, g.union_area, g.upazila, g.district, g.post_code, g.landmark]
    .filter((p) => p && String(p).trim())
    .join(", ");
}

function fmtDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function fmtAgo(iso) {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  return fmtDate(iso);
}

function fmtCurrency(n) {
  if (n === null || n === undefined) return "—";
  return `৳${Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function fmtWindow(seconds) {
  if (seconds === null || seconds === undefined) return null;
  if (seconds <= 0) return { label: "Closed", tone: "closed" };
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const label = h > 0 ? `${h}h ${m}m` : `${m}m`;
  if (seconds < 30 * 60) return { label, tone: "red" };
  if (seconds < 2 * 60 * 60) return { label, tone: "amber" };
  return { label, tone: "green" };
}

const WINDOW_BADGE = {
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 animate-pulse",
  red: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50 animate-pulse",
  closed: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700 line-through",
};

const chip = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border whitespace-nowrap";

const inTab = (g, tab) => tab === "all" || (g.sections || []).some((s) => s.status === tab);
const sectionStatuses = (g) => [...new Set((g.sections || []).map((s) => s.status).filter(Boolean))];

function matchesSearch(g, q) {
  if (!q) return true;
  const hay = [g.order_code, g.customer_name, g.customer_phone, g.transaction_id].filter(Boolean).join(" ").toLowerCase();
  return hay.includes(q.toLowerCase());
}

function StatusChips({ group }) {
  return sectionStatuses(group).map((st) => (
    <span key={st} className={`${chip} ${STATUS_BADGE[st] || STATUS_BADGE.awaiting_admin_review}`}>
      {STATUS_LABEL[st] || st.replace(/_/g, " ")}
    </span>
  ));
}

function WindowChip({ group }) {
  const win = fmtWindow(group.messaging_window_remaining_seconds);
  if (!win) return null;
  return (
    <span className={`${chip} ${WINDOW_BADGE[win.tone]}`} title="Meta 24-hour messaging window remaining">
      ⏱ {win.label}
    </span>
  );
}

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }).catch(() => {});
      }}
      className="ml-2 inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}
function ConfirmActionModal({ title, description, confirmLabel, tone, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toneClass = tone === "danger"
    ? "bg-rose-600 hover:bg-rose-500 shadow-rose-600/20"
    : "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20";

  async function handleConfirm() {
    setBusy(true); setErr("");
    try { await onConfirm(); onClose(); }
    catch (e) { setErr(e.message); setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">{description}</p>
        </div>
        {err && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{err}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy}
            className="flex-1 py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={handleConfirm} disabled={busy}
            className={`flex-1 py-2.5 px-4 rounded-2xl text-white text-xs font-extrabold shadow-md transition-all disabled:opacity-50 active:scale-[0.98] ${toneClass}`}>
            {busy ? "…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}


function OrderCard({ group, active, onSelect }) {
  const items = (group.sections || []).flatMap((s) => (s.items || []).map((it) => ({ ...it, preorder: s.section === "preorder" })));
  const shown = items.slice(0, 2);
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid="order-card"
      aria-current={active ? "true" : undefined}
      className={`w-full text-left rounded-2xl border p-4 transition-all ${
        active
          ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20 dark:border-brand-500 dark:bg-brand-500/10"
          : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{group.customer_name || "—"}</p>
          <p className="mt-0.5 font-mono text-[11px] font-bold text-slate-400">
            #{group.order_code || String(group.id).slice(0, 8)} · {fmtAgo(group.created_at)}
          </p>
        </div>
        <p className="shrink-0 text-sm font-black text-slate-900 dark:text-white">{fmtCurrency(group.total_price)}</p>
      </div>
      <ul className="mt-2.5 space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
        {shown.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5 min-w-0">
            <span className="truncate">{it.product_name}</span>
            <span className="shrink-0 text-slate-400">×{it.quantity}</span>
            {it.preorder && <span className={`${chip} ${STATUS_BADGE.preorder}`}>PRE</span>}
          </li>
        ))}
        {items.length > shown.length && (
          <li className="text-[11px] text-slate-400">+{items.length - shown.length} more</li>
        )}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <StatusChips group={group} />
        <WindowChip group={group} />
      </div>
    </button>
  );
}

function SectionBlock({ group, sec, busyId, onApprove, onDelete }) {
  const items = sec.items || [];
  const pre = sec.section === "preorder";
  const isPending = sec.status === "awaiting_admin_review";
  const windowClosed = fmtWindow(group.messaging_window_remaining_seconds)?.tone === "closed";
  return (
    <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden" data-testid={`section-${sec.section}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="flex items-center gap-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            {pre ? "Pre-order" : "Ready to ship"}
          </h4>
          <span className={`${chip} ${STATUS_BADGE[sec.status] || STATUS_BADGE.awaiting_admin_review}`}>
            {STATUS_LABEL[sec.status] || sec.status?.replace(/_/g, " ")}
          </span>
        </div>
        {pre && sec.can_convert !== undefined && (
          <span className={`text-[11px] font-bold ${sec.can_convert ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
            {sec.can_convert ? "Stock available" : "Waiting for stock"}
          </span>
        )}
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {items.length === 0 && <li className="px-4 py-3 text-xs italic text-slate-400">No items</li>}
        {items.map((it, i) => (
          <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{it.product_name}</p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{it.quantity} × {fmtCurrency(it.price)}</p>
            </div>
            <p className="shrink-0 text-sm font-black text-slate-900 dark:text-white">{fmtCurrency(Number(it.price) * Number(it.quantity))}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3 dark:border-slate-800">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {Number(sec.delivery_charge || 0) > 0 && <>Delivery {fmtCurrency(sec.delivery_charge)} · </>}
          Total <span className="font-black text-slate-900 dark:text-white">{fmtCurrency(sec.total_price)}</span>
        </p>
        {isPending && (
          <div className="flex w-full gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => onDelete(sec)}
              className="flex-1 sm:flex-none rounded-xl border border-rose-200 px-4 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              Delete
            </button>
            <button
              type="button"
              data-testid="approve"
              onClick={() => onApprove(sec)}
              disabled={busyId === sec.id || windowClosed}
              className="flex-1 sm:flex-none rounded-xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-50"
            >
              {busyId === sec.id ? "Approving…" : pre ? "Approve pre-order" : "Approve"}
            </button>
          </div>
        )}
      </div>
      {isPending && windowClosed && (
        <p className="border-t border-slate-200/80 px-4 py-2 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          The 24-hour Messenger window is closed, so the customer can't be notified automatically.
        </p>
      )}
    </section>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/30">
      <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{title}</p>
      {children}
    </div>
  );
}

function OrderDetail({ group, busyId, onBack, onApprove, onDelete, onWrongPayment, onFlag }) {
  const windowClosed = fmtWindow(group.messaging_window_remaining_seconds)?.tone === "closed";
  const correctable = (group.sections || []).some(
    (s) => s.status === "awaiting_admin_review" || s.status === "awaiting_payment_correction",
  );
  const sections = [...(group.sections || [])].sort((a, b) => (a.section === "preorder") - (b.section === "preorder"));
  return (
    <div className="flex h-full flex-col" data-testid="order-detail">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="lg:hidden -ml-1 flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Back to orders"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-black text-slate-900 dark:text-white">
            #{group.order_code || String(group.id).slice(0, 8)}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Placed {fmtDate(group.created_at)}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5"><WindowChip group={group} /></div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoCard title="Customer">
            <p className="text-sm font-bold text-slate-900 dark:text-white">{group.customer_name || "—"}</p>
            {group.customer_phone && (
              <a href={`tel:${group.customer_phone}`} className="mt-0.5 inline-block text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
                📞 {group.customer_phone}
              </a>
            )}
          </InfoCard>
          <InfoCard title="Delivery address">
            <p className="text-sm font-semibold text-slate-900 dark:text-white break-words">{formatGroupAddress(group) || "—"}</p>
            {group.delivery_zone && <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Zone: {group.delivery_zone}</p>}
          </InfoCard>
        </div>

        <InfoCard title="Payment">
          <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1.5 text-xs">
            <dt className="text-slate-500 dark:text-slate-400">Method</dt>
            <dd className="font-bold capitalize text-slate-900 dark:text-white">{group.payment_method || "—"}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Transaction ID</dt>
            <dd className="flex flex-wrap items-center gap-y-1 font-mono font-bold text-slate-900 dark:text-white break-all">
              {group.transaction_id || "—"}<CopyButton text={group.transaction_id} />
            </dd>
            <dt className="text-slate-500 dark:text-slate-400">Paid from</dt>
            <dd className="font-mono font-bold text-slate-900 dark:text-white">{group.payment_phone || "—"}</dd>
          </dl>
          {correctable && (
            <button
              type="button"
              data-testid="flag-customer"
              onClick={onFlag}
              title="Stop automatic replies to this customer for some days"
              className="mt-3 mr-2 h-9 rounded-xl border border-rose-200 px-3 text-[11px] font-extrabold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              Flag customer (fake orders)
            </button>
          )}
          {correctable && (
            <button
              type="button"
              onClick={onWrongPayment}
              disabled={windowClosed}
              title={windowClosed ? "Meta window closed — customer cannot be messaged" : "Ask the customer to send the payment details again"}
              className="mt-3 rounded-xl border border-orange-200 px-3 py-1.5 text-[11px] font-extrabold text-orange-700 hover:bg-orange-50 disabled:opacity-50 dark:border-orange-900/60 dark:text-orange-300 dark:hover:bg-orange-950/40"
            >
              Wrong payment? Ask customer to resend
            </button>
          )}
        </InfoCard>

        {sections.map((sec) => (
          <SectionBlock key={sec.id} group={group} sec={sec} busyId={busyId} onApprove={onApprove} onDelete={onDelete} />
        ))}

        <div className="rounded-2xl border border-slate-200/80 p-4 text-xs dark:border-slate-800">
          <div className="flex justify-between text-slate-500 dark:text-slate-400"><span>Subtotal</span><span className="font-bold text-slate-900 dark:text-white">{fmtCurrency(group.subtotal)}</span></div>
          <div className="mt-1 flex justify-between text-slate-500 dark:text-slate-400"><span>Delivery</span><span className="font-bold text-slate-900 dark:text-white">{fmtCurrency(group.delivery_charge)}</span></div>
          <div className="mt-2 flex justify-between border-t border-slate-200/80 pt-2 text-sm font-black text-slate-900 dark:border-slate-800 dark:text-white"><span>Total</span><span>{fmtCurrency(group.total_price)}</span></div>
        </div>
      </div>
    </div>
  );
}

// Matches Tailwind's `lg` breakpoint: details sit beside the list at this width
// and open full-screen below it.
function useIsDesktop() {
  const query = "(min-width: 1024px)";
  const [desktop, setDesktop] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return desktop;
}

export default function PageOrders() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const [tab, setTab] = useState("awaiting_admin_review");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [wrongPaymentTarget, setWrongPaymentTarget] = useState(null);
  const [flagTarget, setFlagTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);
  const isDesktop = useIsDesktop();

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
          : "Order approved, but Meta window is closed so no automated message was sent.",
      });
      qc.invalidateQueries({ queryKey: ["page-orders"] });
    } catch (e) {
      setBanner({ type: "error", text: e.message });
    } finally {
      setBusyId(null);
    }
  }

  async function onDeleteConfirmed(secId) {
    await deleteOrder(secId);
    setBanner({ type: "success", text: "Order section deleted." });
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
    onDelete: (sec) => setDeleteTarget({ group: shown, section: sec }),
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
              Confirm orders within 24 hours. Unconfirmed orders are deleted automatically after 24 hours.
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

      {deleteTarget && (
        <ConfirmActionModal
          title="Delete this part of the order?"
          description={`The ${deleteTarget.section.section === "preorder" ? "pre-order" : "ready-to-ship"} part of order ${deleteTarget.group.order_code || String(deleteTarget.group.id).slice(0, 8)} will be permanently removed. If it's the only part left, the whole order is deleted.`}
          confirmLabel="Delete"
          tone="danger"
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => onDeleteConfirmed(deleteTarget.section.id)}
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
