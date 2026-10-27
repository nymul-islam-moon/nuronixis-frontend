// Small pieces shared by the manager screens and the super admin's Managers screens.
export const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";
export const inputCls = "w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all";
export const primaryBtn = "inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed";
export const ghostBtn = "inline-flex items-center justify-center px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50";
export const dangerBtn = "inline-flex items-center justify-center px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded-2xl transition-all disabled:opacity-50";

export function Field({ label, children, hint }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="fixed inset-0 z-[100010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold" aria-label="Close">✕</button>
        </div>
        {children}
        {footer && <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  );
}

const TONE = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
  rejected: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  grace: "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  none: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};
export function Badge({ value, label }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${TONE[value] || TONE.none}`}>
      {label || String(value || "none").replace(/_/g, " ")}
    </span>
  );
}

export const KIND_LABEL = {
  subscription_assign: "Assign a plan",
  subscription_topup: "Top up messages",
  page_delete: "Delete the Page",
};

export const dateTime = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
export const dateOnly = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—");

// What a request is about, in one line (plan + amount + how it was paid).
export function requestSummary(r) {
  const d = r.data || {};
  if (r.kind === "subscription_assign") return `${d.bundle_pack_code} · ${d.selected_products} products · ৳${d.amount_paid_bdt} via ${d.payment_method}${d.payment_ref ? ` (${d.payment_ref})` : ""}`;
  if (r.kind === "subscription_topup") return `+${d.messages} messages · ৳${d.amount_paid_bdt} via ${d.payment_method}${d.payment_ref ? ` (${d.payment_ref})` : ""}`;
  return d.note || "";
}
