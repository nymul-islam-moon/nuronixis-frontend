import { useState, useEffect } from "react";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import {
  fetchPlan,
  fetchPlans,
  createPlan,
  updatePlan,
  deactivatePlan,
  deletePlanHard,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

/* ── Helpers ── */
function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtPrice(cents, currency = "BDT") {
  return `${(cents / 100).toLocaleString("en-BD", { minimumFractionDigits: 2 })} ${currency}`;
}

function parsePriceToCents(value) {
  const n = parseFloat(value);
  return isNaN(n) ? 0 : Math.round(n * 100);
}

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

/* ── Status badge ── */
function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inactive
    </span>
  );
}

/* ── Skeleton rows ── */
function SkeletonRows({ cols = 7, rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className="px-5 py-4 sm:px-6">
          <span className="inline-block h-4 w-full max-w-[120px] rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

/* ── Input field ── */
function Field({ label, numeric = false, decimal = false, value, onChange, placeholder, required, hint }) {
  function handleKey(e) {
    if (!numeric) return;
    const allowed = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"];
    if (allowed.includes(e.key)) return;
    if (decimal && e.key === "." && !e.currentTarget.value.includes(".")) return;
    if (!/^\d$/.test(e.key)) e.preventDefault();
  }

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type="text"
        inputMode={decimal ? "decimal" : numeric ? "numeric" : "text"}
        value={value}
        onChange={onChange}
        onKeyDown={handleKey}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
      />
      {hint && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}

/* ── Plan form fields (shared by create/edit) ── */
function PlanFields({ form, set, error }) {
  return (
    <>
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
      )}
      <Field
        label="Plan Name"
        value={form.display_name}
        onChange={set("display_name")}
        placeholder="e.g. Basic Monthly"
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Price"
          numeric
          decimal
          value={form.price}
          onChange={set("price")}
          placeholder="5000.00"
          required
          hint="Amount in selected currency"
        />
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Currency</label>
          <select
            value={form.currency}
            onChange={set("currency")}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
          >
            <option value="BDT">BDT</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
      </div>
      <Field
        label="Duration (days)"
        numeric
        value={form.duration_days}
        onChange={set("duration_days")}
        placeholder="30"
        required
        hint="Number of days the subscription is valid"
      />
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => set("is_active")({ target: { value: !form.is_active } })}
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${form.is_active ? "bg-brand-500" : "bg-gray-200 dark:bg-gray-700"}`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${form.is_active ? "translate-x-5" : "translate-x-0"}`} />
        </button>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {form.is_active ? "Active" : "Inactive"}
        </span>
      </div>
    </>
  );
}

const EMPTY_FORM = { display_name: "", price: "", currency: "BDT", duration_days: "", is_active: true };

/* ── Create Modal ── */
function CreateModal({ onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const price_cents = parsePriceToCents(form.price);
    if (price_cents < 0) { setError("Price must be 0 or more."); return; }
    const duration_days = parseInt(form.duration_days, 10);
    if (!duration_days || duration_days < 1) { setError("Duration must be at least 1 day."); return; }
    setLoading(true);
    try {
      const plan = await createPlan({
        display_name: form.display_name,
        price_cents,
        currency: form.currency,
        duration_days,
        is_active: form.is_active,
      });
      onCreated(plan);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Create Plan</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <PlanFields form={form} set={set} error={error} />
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Edit Modal ── */
function EditModal({ plan, onClose, onUpdated }) {
  const [form, setForm] = useState({
    display_name: plan.display_name || "",
    price: (plan.price_cents / 100).toString(),
    currency: plan.currency || "BDT",
    duration_days: plan.duration_days?.toString() || "",
    is_active: plan.is_active,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const price_cents = parsePriceToCents(form.price);
    if (price_cents < 0) { setError("Price must be 0 or more."); return; }
    const duration_days = parseInt(form.duration_days, 10);
    if (!duration_days || duration_days < 1) { setError("Duration must be at least 1 day."); return; }
    setLoading(true);
    try {
      const payload = {};
      if (form.display_name !== plan.display_name) payload.display_name = form.display_name;
      if (price_cents !== plan.price_cents) payload.price_cents = price_cents;
      if (form.currency !== plan.currency) payload.currency = form.currency;
      if (duration_days !== plan.duration_days) payload.duration_days = duration_days;
      if (form.is_active !== plan.is_active) payload.is_active = form.is_active;
      const updated = await updatePlan(plan.id, payload);
      onUpdated(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Edit Plan</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <PlanFields form={form} set={set} error={error} />
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Delete Confirm Modal ── */
function DeleteModal({ plan, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setError("");
    setLoading(true);
    try {
      await deletePlanHard(plan.id);
      onDeleted(plan.id);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <div className="flex justify-center mb-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10">
            <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
          </div>
        </div>
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Delete Plan</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-2">
          Permanently delete <span className="font-medium text-gray-700 dark:text-gray-300">{plan.display_name}</span>?
        </p>
        <p className="text-center text-xs text-amber-600 dark:text-amber-400 mb-5">
          This will fail if any subscription references this plan. Use deactivate instead to hide it.
        </p>
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
        )}
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button onClick={handleDelete} disabled={loading} className="flex-1 h-11 rounded-lg bg-red-500 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60 transition-colors">
            {loading ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Plan show modal ── */
function ShowModal({ planId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPlan(planId)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [planId]);

  function fmtDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Plan Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-3">
          {loading && (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-5 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          {data && (
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Name",     value: data.display_name },
                { label: "Code",     value: data.code },
                { label: "Price",    value: `${(data.price_cents / 100).toLocaleString("en-BD", { minimumFractionDigits: 2 })} ${data.currency}` },
                { label: "Duration", value: `${data.duration_days} ${data.duration_days === 1 ? "day" : "days"}` },
                { label: "Status",   value: data.is_active ? "Active" : "Inactive" },
                { label: "Created",  value: fmtDate(data.created_at) },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                  <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-white/90 break-all">{value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="px-6 pb-5">
          <button onClick={onClose} className="w-full h-10 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 20;

/* ── Main page ── */
export default function Plans() {
  const qc = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showTarget, setShowTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const { data: pageData, isLoading, error } = useQuery({
    queryKey: ["plans", offset, search],
    queryFn: () => fetchPlans({ offset, limit: PAGE_SIZE, search }),
    placeholderData: keepPreviousData,
  });
  useAuthGuard(error);

  const plans = pageData?.items ?? [];
  const pagination = pageData?.pagination ?? { count: 0, offset, limit: PAGE_SIZE, has_next: false };
  const loading = isLoading;

  // 400ms debounce — reset offset on new search
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setOffset(0); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const currentPage = Math.floor(pagination.offset / PAGE_SIZE) + 1;
  const totalPages  = Math.ceil(pagination.count / PAGE_SIZE) || 1;

  function goToPage(page) { setOffset((page - 1) * PAGE_SIZE); }

  function invalidate() { qc.invalidateQueries({ queryKey: ["plans"] }); }

  async function handleToggleActive(plan) {
    setActionLoading(plan.id);
    try {
      await (plan.is_active ? deactivatePlan(plan.id) : updatePlan(plan.id, { is_active: true }));
      invalidate();
    } catch {
      // keep state
    } finally {
      setActionLoading(null);
    }
  }

  function onCreated() { setShowCreate(false); setOffset(0); invalidate(); }
  function onUpdated()  { setEditTarget(null); invalidate(); }
  function onDeleted()  { setDeleteTarget(null); invalidate(); }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">

        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Plans</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage subscription plans available to customers.</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Plan
          </button>
        </div>

        {/* Stat cards — use real total count from pagination */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Plans"  value={loading ? null : pagination.count} dot="bg-orange-400" loading={loading} />
          <StatCard label="Active"       value={loading ? null : plans.filter((p) => p.is_active).length}  dot="bg-green-500" loading={loading} />
          <StatCard label="Inactive"     value={loading ? null : plans.filter((p) => !p.is_active).length} dot="bg-gray-400"  loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Header: title + search */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Plan List
              {!loading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {pagination.count} {pagination.count === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            <div className="relative w-full sm:w-64">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search plan name…"
                autoComplete="off"
                className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          <div className="max-w-full overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Name", "Code", "Price", "Duration", "Status", "Created", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={7} rows={5} />
                ) : plans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search ? `No plans match "${search}".` : 'No plans yet. Click "Add Plan" to create one.'}
                    </td>
                  </tr>
                ) : (
                  plans.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-medium text-gray-800 dark:text-white/90">{p.display_name}</span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <code className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded">
                          {p.code.slice(0, 8)}…
                        </code>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                          {fmtPrice(p.price_cents, p.currency)}
                        </span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {p.duration_days} {p.duration_days === 1 ? "day" : "days"}
                        </span>
                      </td>
                      <td className="px-5 py-4 sm:px-6"><Badge active={p.is_active} /></td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{fmtDate(p.created_at)}</span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <KebabMenu items={[
                          { label: "View Details",  onClick: () => setShowTarget(p) },
                          "divider",
                          { label: "Edit",          onClick: () => setEditTarget(p) },
                          { label: p.is_active ? "Deactivate" : "Activate", onClick: () => handleToggleActive(p), disabled: actionLoading === p.id },
                          "divider",
                          { label: "Delete",        onClick: () => setDeleteTarget(p), danger: true },
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination footer */}
          {!loading && pagination.count > PAGE_SIZE && (
            <div className="flex items-center justify-between px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Page <span className="font-medium text-gray-700 dark:text-gray-300">{currentPage}</span> of{" "}
                <span className="font-medium text-gray-700 dark:text-gray-300">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-white/5 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                  </svg>
                  Prev
                </button>
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={!pagination.has_next}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-white/5 transition-colors"
                >
                  Next
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showTarget && <ShowModal planId={showTarget.id} onClose={() => setShowTarget(null)} />}
      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreated={onCreated} />}
      {editTarget && <EditModal plan={editTarget} onClose={() => setEditTarget(null)} onUpdated={onUpdated} />}
      {deleteTarget && <DeleteModal plan={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={onDeleted} />}
    </Layout>
  );
}
