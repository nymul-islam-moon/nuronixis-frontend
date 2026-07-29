import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import {
  fetchSubscriptions, fetchPages, fetchPlans,
  createSubscription, cancelSubscription,
  adjustSubscriptionDays, updateSubscriptionPayment,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

/* ── Helpers ── */
function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtCents(c) {
  if (c == null) return "—";
  return "৳" + (c / 100).toLocaleString();
}
function fmtMethod(m) {
  return { cash: "Cash", bkash: "bKash", nagad: "Nagad", bank_transfer: "Bank Transfer", other: "Other" }[m] ?? m ?? "—";
}

const PAYMENT_METHODS = ["cash", "bkash", "nagad", "bank_transfer", "other"];

const STATUS_STYLE = {
  active:    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  queued:    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  expired:   "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
  cancelled: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

/* ── Stat card ── */
function StatCard({ label, value, dot, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
        {loading
          ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          : value ?? 0}
      </p>
      {dot && <span className={`mt-2 inline-block w-1.5 h-1.5 rounded-full ${dot}`} />}
    </div>
  );
}

/* ── Skeleton rows ── */
function SkeletonRows({ cols = 8, rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className="px-5 py-4 sm:px-6">
          <span className="inline-block h-4 w-full max-w-[100px] rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

/* ── Create Subscription Modal ── */
function CreateModal({ pages, plans, onClose, onCreated }) {
  const [form, setForm] = useState({
    page_id: "", plan_id: "", amount: "",
    payment_method: "cash", payment_ref: "", payment_note: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  function set(key) { return (e) => setForm((f) => ({ ...f, [key]: e.target.value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.page_id) { setError("Select a page."); return; }
    if (!form.plan_id) { setError("Select a plan."); return; }
    if (!form.amount)  { setError("Enter amount paid."); return; }
    setLoading(true); setError("");
    try {
      await createSubscription(form.page_id, {
        plan_id: form.plan_id,
        amount_paid_cents: Math.round(parseFloat(form.amount) * 100),
        payment_method: form.payment_method,
        ...(form.payment_ref  ? { payment_ref:  form.payment_ref }  : {}),
        ...(form.payment_note ? { payment_note: form.payment_note } : {}),
      });
      onCreated();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  const selectCls = "w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus:outline-none focus:border-brand-300";
  const inputCls  = "w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 focus:outline-none focus:border-brand-300";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Add Subscription</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form id="create-sub-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-4">
          {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Page <span className="text-red-500">*</span></label>
            <select value={form.page_id} onChange={set("page_id")} className={selectCls}>
              <option value="">Select page…</option>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.page_name || p.page_username}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Plan <span className="text-red-500">*</span></label>
            <select value={form.plan_id} onChange={set("plan_id")} className={selectCls}>
              <option value="">Select plan…</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name} — ৳{(p.price_cents / 100).toLocaleString()} / {p.duration_days}d
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Amount Paid (BDT) <span className="text-red-500">*</span></label>
              <input type="number" min="1" step="0.01" placeholder="e.g. 5000" value={form.amount} onChange={set("amount")} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Payment Method <span className="text-red-500">*</span></label>
              <select value={form.payment_method} onChange={set("payment_method")} className={selectCls}>
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{fmtMethod(m)}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Ref / Txn ID</label>
              <input placeholder="Optional" value={form.payment_ref} onChange={set("payment_ref")} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Note</label>
              <input placeholder="Optional admin note" value={form.payment_note} onChange={set("payment_note")} className={inputCls} />
            </div>
          </div>
        </form>
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button type="submit" form="create-sub-form" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
            {loading ? "Adding…" : "Add Subscription"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Adjust Days Modal ── */
function AdjustDaysModal({ sub, onClose, onSaved }) {
  const [value, setValue]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!value) return;
    setLoading(true); setError("");
    try {
      await adjustSubscriptionDays(sub.id, parseInt(value));
      onSaved();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Adjust Days</h2>
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-5">
          Currently <span className="font-medium text-gray-700 dark:text-gray-300">{sub.remaining_days} days</span> remaining. Use a positive number to add, negative to deduct.
        </p>
        {error && <p className="mb-3 text-sm text-red-500">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="number"
            placeholder="e.g. 5 or -2"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
            className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 dark:border-gray-700 dark:text-white/90 focus:outline-none focus:border-brand-300"
          />
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading || !value} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Edit Payment Modal ── */
function EditPaymentModal({ sub, onClose, onSaved }) {
  const [form, setForm] = useState({
    payment_method: sub.payment_method ?? "cash",
    payment_ref:    sub.payment_ref    ?? "",
    payment_note:   sub.payment_note   ?? "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  function set(key) { return (e) => setForm((f) => ({ ...f, [key]: e.target.value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await updateSubscriptionPayment(sub.id, {
        payment_method: form.payment_method,
        ...(form.payment_ref  ? { payment_ref:  form.payment_ref }  : {}),
        ...(form.payment_note ? { payment_note: form.payment_note } : {}),
      });
      onSaved();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  const inputCls = "w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 focus:outline-none focus:border-brand-300";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white/90 mb-5">Edit Payment</h2>
        {error && <p className="mb-3 text-sm text-red-500">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Method</label>
            <select value={form.payment_method} onChange={set("payment_method")} className={inputCls.replace("h-9", "h-9")}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{fmtMethod(m)}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Ref / Txn ID</label>
            <input placeholder="Optional" value={form.payment_ref} onChange={set("payment_ref")} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Note</label>
            <input placeholder="Optional" value={form.payment_note} onChange={set("payment_note")} className={inputCls} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Main Page ── */
export default function Subscriptions() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch]             = useState("");
  const [showCreate, setShowCreate]     = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(null);

  const { data: subsData, isLoading, error } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: fetchSubscriptions,
  });
  const { data: pagesData } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: plansData } = useQuery({
    queryKey: ["plans-all"],
    queryFn: () => fetchPlans({ limit: 100 }),
  });
  useAuthGuard(error);

  const loading = isLoading;
  const allSubs = subsData?.items ?? [];
  const pages   = pagesData?.items ?? [];
  const plans   = plansData?.items ?? [];
  const activePlans = plans.filter((p) => p.is_active);

  const pageMap = Object.fromEntries(pages.map((p) => [p.id, p]));
  const planMap = Object.fromEntries(plans.map((p) => [p.id, p]));

  const counts = {
    total:     allSubs.length,
    active:    allSubs.filter((s) => s.status === "active").length,
    queued:    allSubs.filter((s) => s.status === "queued").length,
    expired:   allSubs.filter((s) => s.status === "expired").length,
  };

  const filtered = allSubs.filter((s) => {
    const matchStatus = statusFilter === "all" || s.status === statusFilter;
    if (!matchStatus) return false;
    const q = search.toLowerCase();
    if (!q) return true;
    const page = pageMap[s.page_id];
    const plan = planMap[s.plan_id];
    return (
      page?.page_name?.toLowerCase().includes(q) ||
      page?.page_username?.toLowerCase().includes(q) ||
      plan?.display_name?.toLowerCase().includes(q) ||
      s.payment_method?.toLowerCase().includes(q) ||
      s.payment_ref?.toLowerCase().includes(q)
    );
  });

  function invalidate() { qc.invalidateQueries({ queryKey: ["subscriptions"] }); }

  async function handleCancel(sub) {
    setCancelLoading(sub.id);
    try { await cancelSubscription(sub.id); invalidate(); }
    catch {}
    finally { setCancelLoading(null); }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">

        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Subscriptions</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage page subscriptions, payments, and LLM access.</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Subscription
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total"   value={counts.total}   dot="bg-brand-500"  loading={loading} />
          <StatCard label="Active"  value={counts.active}  dot="bg-green-500"  loading={loading} />
          <StatCard label="Queued"  value={counts.queued}  dot="bg-amber-400"  loading={loading} />
          <StatCard label="Expired" value={counts.expired} dot="bg-gray-400"   loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Toolbar */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Subscription List
              {!loading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {filtered.length} {filtered.length === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            <div className="flex items-center gap-3">
              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-gray-200 bg-transparent px-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 focus:outline-none focus:border-brand-300"
              >
                {["all","active","queued","expired","cancelled"].map((s) => (
                  <option key={s} value={s}>{s === "all" ? "All Statuses" : s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
              {/* Search */}
              <div className="relative w-full sm:w-60">
                <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search page, plan, ref…"
                  autoComplete="off"
                  className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>
          </div>

          {/* Table scroll wrapper */}
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Page", "Plan", "Status", "Days Left", "Amount", "Method", "Ref", "Starts", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <SkeletonRows cols={9} rows={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      No subscriptions found.
                    </td>
                  </tr>
                ) : filtered.map((sub) => {
                  const page = pageMap[sub.page_id];
                  const plan = planMap[sub.plan_id];
                  return (
                    <tr key={sub.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-white/[0.02] transition-colors">
                      {/* Page */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-medium text-gray-800 dark:text-white/90 whitespace-nowrap">
                          {page?.page_name || page?.page_username || "—"}
                        </span>
                      </td>
                      {/* Plan */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {plan?.display_name ?? "—"}
                        </span>
                      </td>
                      {/* Status */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${STATUS_STYLE[sub.status] ?? STATUS_STYLE.expired}`}>
                          {sub.status}
                        </span>
                      </td>
                      {/* Days */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className={`text-sm font-medium ${sub.remaining_days <= 3 && sub.status === "active" ? "text-red-500" : "text-gray-700 dark:text-gray-300"}`}>
                          {sub.remaining_days}
                        </span>
                      </td>
                      {/* Amount */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">{fmtCents(sub.amount_paid_cents)}</span>
                      </td>
                      {/* Method */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-600 dark:text-gray-300">{fmtMethod(sub.payment_method)}</span>
                      </td>
                      {/* Ref */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-xs font-mono text-gray-500 dark:text-gray-400">{sub.payment_ref || "—"}</span>
                      </td>
                      {/* Starts */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">{fmtDate(sub.starts_at)}</span>
                      </td>
                      {/* Actions */}
                      <td className="px-5 py-4 sm:px-6">
                        <KebabMenu items={[
                          ...(sub.status === "active" || sub.status === "queued"
                            ? [{ label: "Adjust Days", onClick: () => setAdjustTarget(sub) }]
                            : []),
                          { label: "Edit Payment", onClick: () => setPaymentTarget(sub) },
                          ...(sub.status === "queued"
                            ? ["divider", { label: "Cancel", onClick: () => handleCancel(sub), disabled: cancelLoading === sub.id, danger: true }]
                            : []),
                        ]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showCreate && (
        <CreateModal
          pages={pages}
          plans={activePlans}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); invalidate(); }}
        />
      )}
      {adjustTarget && (
        <AdjustDaysModal
          sub={adjustTarget}
          onClose={() => setAdjustTarget(null)}
          onSaved={() => { setAdjustTarget(null); invalidate(); }}
        />
      )}
      {paymentTarget && (
        <EditPaymentModal
          sub={paymentTarget}
          onClose={() => setPaymentTarget(null)}
          onSaved={() => { setPaymentTarget(null); invalidate(); }}
        />
      )}
    </Layout>
  );
}
