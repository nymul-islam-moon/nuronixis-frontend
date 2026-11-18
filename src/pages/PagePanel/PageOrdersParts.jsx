import { useState, useEffect } from "react";
import ProductCode from "../../components/ProductCode";

// An order (group) is in a tab when any of its sections has that status — the
// same rule the server uses for ?status=.
export const TABS = [
  { value: "awaiting_admin_review", label: "Needs review" },
  { value: "awaiting_payment_correction", label: "Payment fix" },
  { value: "preorder", label: "Pre-order" },
  { value: "confirmed", label: "Confirmed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

export const STATUS_LABEL = {
  awaiting_admin_review: "Needs review",
  awaiting_payment_correction: "Payment fix",
  preorder: "Pre-order",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
};

export const STATUS_BADGE = {
  awaiting_admin_review: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
  awaiting_payment_correction: "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 border-orange-200 dark:border-orange-800/50",
  preorder: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50",
  confirmed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
  cancelled: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
};

// An order brought back from the Google Sheet (Fetch): the Messenger window is over and it holds no stock yet.
export function FromSheetChip({ group }) {
  if (!group.from_sheet_at) return null;
  return (
    <span className={`${chip} bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800/50`}
      title="Fetched back from your Google Sheet. It goes back to the sheet at a later daily export." data-testid="from-sheet">
      From sheet
    </span>
  );
}

export function formatGroupAddress(g) {
  return [g.street_address, g.union_area, g.upazila, g.district, g.post_code, g.landmark]
    .filter((p) => p && String(p).trim())
    .join(", ");
}

export function fmtDate(iso) {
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

export function fmtAgo(iso) {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  return fmtDate(iso);
}

export function fmtCurrency(n) {
  if (n === null || n === undefined) return "—";
  return `৳${Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function fmtWindow(seconds) {
  if (seconds === null || seconds === undefined) return null;
  if (seconds <= 0) return { label: "Closed", tone: "closed" };
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const label = h > 0 ? `${h}h ${m}m` : `${m}m`;
  if (seconds < 30 * 60) return { label, tone: "red" };
  if (seconds < 2 * 60 * 60) return { label, tone: "amber" };
  return { label, tone: "green" };
}

export const WINDOW_BADGE = {
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 animate-pulse",
  red: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50 animate-pulse",
  closed: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700 line-through",
};

export const chip = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border whitespace-nowrap";

export const inTab = (g, tab) => tab === "all" || (g.sections || []).some((s) => s.status === tab);
export const sectionStatuses = (g) => [...new Set((g.sections || []).map((s) => s.status).filter(Boolean))];

export function matchesSearch(g, q) {
  if (!q) return true;
  const hay = [g.order_code, g.customer_name, g.customer_phone, g.transaction_id].filter(Boolean).join(" ").toLowerCase();
  return hay.includes(q.toLowerCase());
}

export function StatusChips({ group }) {
  return sectionStatuses(group).map((st) => (
    <span key={st} className={`${chip} ${STATUS_BADGE[st] || STATUS_BADGE.awaiting_admin_review}`}>
      {STATUS_LABEL[st] || st.replace(/_/g, " ")}
    </span>
  ));
}

export function WindowChip({ group }) {
  const win = fmtWindow(group.messaging_window_remaining_seconds);
  if (!win) return null;
  return (
    <span className={`${chip} ${WINDOW_BADGE[win.tone]}`} title="Meta 24-hour messaging window remaining">
      ⏱ {win.label}
    </span>
  );
}

export function CopyButton({ text }) {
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
export function ConfirmActionModal({ title, description, confirmLabel, tone, onClose, onConfirm }) {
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


export function OrderCard({ group, active, onSelect }) {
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
            <ProductCode code={it.code} />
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
        <FromSheetChip group={group} />
        {!group.from_sheet_at && <WindowChip group={group} />}
      </div>
    </button>
  );
}

export function SectionBlock({ group, sec, busyId, onApprove, onCancel }) {
  const items = sec.items || [];
  const pre = sec.section === "preorder";
  const canApprove = sec.status === "awaiting_admin_review" || sec.status === "preorder";
  const canCancel = canApprove || sec.status === "awaiting_payment_correction";
  const fromSheet = !!group.from_sheet_at;
  const productGone = fromSheet && items.some((it) => !it.product_id);          // can only be cancelled
  const needsStock = productGone || (sec.status === "preorder" && sec.can_convert === false);   // approving takes stock now
  const windowClosed = fromSheet || fmtWindow(group.messaging_window_remaining_seconds)?.tone === "closed";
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
              <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <ProductCode code={it.code} />
                <span>{it.product_name}</span>
                {fromSheet && !it.product_id && (
                  <span className={`${chip} bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50`}
                    title="This product was deleted after the order went to your sheet" data-testid="product-removed">
                    Product removed
                  </span>
                )}
              </p>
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
        {canCancel && (
          <div className="flex w-full gap-2 sm:w-auto">
            <button
              type="button"
              data-testid="cancel"
              onClick={() => onCancel(sec)}
              disabled={busyId === sec.id}
              className="flex-1 sm:flex-none rounded-xl border border-rose-200 px-4 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              Cancel order
            </button>
            {canApprove && (
              <button
                type="button"
                data-testid="approve"
                onClick={() => onApprove(sec)}
                disabled={busyId === sec.id || needsStock}
                title={productGone ? "A product of this order no longer exists. Cancel it instead."
                  : needsStock ? "Add stock first: approving a pre-order takes its stock now" : undefined}
                className="flex-1 sm:flex-none rounded-xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-50"
              >
                {busyId === sec.id ? "Saving…" : pre ? "Approve pre-order" : "Approve"}
              </button>
            )}
          </div>
        )}
      </div>
      {canCancel && windowClosed && (
        <p className="border-t border-slate-200/80 px-4 py-2 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {fromSheet
            ? "Fetched from your sheet: the Messenger window is over, so the customer is not messaged. Approving takes the stock now."
            : "The 24-hour Messenger window is closed, so the customer can't be notified automatically."}
        </p>
      )}
    </section>
  );
}

export function InfoCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/30">
      <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{title}</p>
      {children}
    </div>
  );
}

export function OrderDetail({ group, busyId, onBack, onApprove, onCancel, onWrongPayment, onFlag }) {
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
        <div className="flex flex-wrap justify-end gap-1.5">
          <FromSheetChip group={group} />
          {!group.from_sheet_at && <WindowChip group={group} />}
        </div>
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
          <SectionBlock key={sec.id} group={group} sec={sec} busyId={busyId} onApprove={onApprove} onCancel={onCancel} />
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
export function useIsDesktop() {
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