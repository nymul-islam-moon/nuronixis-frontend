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

function fmtNumber(n) {
  return (n ?? 0).toLocaleString("en-BD");
}

function parsePriceToCents(value) {
  const n = parseFloat(value);
  return isNaN(n) ? 0 : Math.round(n * 100);
}

const TIER_OPTIONS = ["starter", "growth", "business"];

const TIER_STYLES = {
  starter:  "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
  growth:   "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400",
  business: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
};

function TierBadge({ tier }) {
  const cls = TIER_STYLES[tier] || "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400";
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${cls}`}>
      {tier || "—"}
    </span>
  );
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
function PlanFields({ form, set, error, isCreate }) {
  return (
    <>
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
      )}
      <div className="grid grid-cols-2 gap-4">
        {isCreate && (
          <Field
            label="Code"
            value={form.code}
            onChange={set("code")}
            placeholder="e.g. starter_balanced"
            required
            hint="Unique identifier, lowercase + underscores"
          />
        )}
        <Field
          label="Plan Name"
          value={form.display_name}
          onChange={set("display_name")}
          placeholder="e.g. Starter — Balanced"
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
            Tier<span className="text-red-500 ml-0.5">*</span>
          </label>
          <select
            value={form.tier}
            onChange={set("tier")}
            required
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
          >
            <option value="">Select tier…</option>
            {TIER_OPTIONS.map((t) => (
              <option key={t} value={t} className="capitalize">{t}</option>
            ))}
          </select>
        </div>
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
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Price"
          numeric
          decimal
          value={form.price}
          onChange={set("price")}
          placeholder="3999.00"
          required
          hint="Amount in selected currency"
        />
        <Field
          label="Duration (days)"
          numeric
          value={form.duration_days}
          onChange={set("duration_days")}
          placeholder="30"
          required
          hint="Length of the billing cycle"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Product Limit"
          numeric
          value={form.product_cap}
          onChange={set("product_cap")}
          placeholder="100"
          required
          hint="Max products a merchant can upload"
        />
        <Field
          label="Message Limit / cycle"
          numeric
          value={form.message_cap}
          onChange={set("message_cap")}
          placeholder="20000"
          required
          hint="Soft monthly ceiling for customer messages"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Description</label>
        <textarea
          value={form.description}
          onChange={set("description")}
          rows={3}
          placeholder="What this plan is best for — the merchant-facing pitch."
          className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Features</label>
        <textarea
          value={form.features}
          onChange={set("features")}
          rows={4}
          placeholder={"One feature per line, e.g.:\nLLM-enriched product descriptions\nSemantic vector search"}
          className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
        />
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">One bullet per line — shown as a checklist on the plan details.</p>
      </div>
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

const EMPTY_FORM = {
  code: "",
  display_name: "",
  tier: "",
  price: "",
  currency: "BDT",
  duration_days: "30",
  product_cap: "",
  message_cap: "",
  description: "",
  features: "",
  is_active: true,
};

function featuresToArray(text) {
  return (text || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function featuresToText(arr) {
  return Array.isArray(arr) ? arr.join("\n") : "";
}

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
    if (!form.code.trim())         { setError("Code is required.");         return; }
    if (!form.display_name.trim()) { setError("Plan name is required.");    return; }
    if (!form.tier)                { setError("Please select a tier.");     return; }
    const price_cents = parsePriceToCents(form.price);
    if (price_cents < 0)           { setError("Price must be 0 or more.");  return; }
    const duration_days = parseInt(form.duration_days, 10);
    if (!duration_days || duration_days < 1) { setError("Duration must be at least 1 day."); return; }
    const product_cap = parseInt(form.product_cap, 10);
    if (!product_cap || product_cap < 1)     { setError("Product limit must be at least 1."); return; }
    const message_cap = parseInt(form.message_cap, 10);
    if (!message_cap || message_cap < 1)     { setError("Message limit must be at least 1."); return; }
    setLoading(true);
    try {
      const plan = await createPlan({
        code: form.code.trim(),
        display_name: form.display_name.trim(),
        tier: form.tier,
        price_cents,
        currency: form.currency,
        duration_days,
        product_cap,
        message_cap,
        description: form.description.trim() || null,
        features: featuresToArray(form.features),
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
      <div className="relative z-10 w-full max-w-2xl mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Create Plan</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <PlanFields form={form} set={set} error={error} isCreate />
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
    code: plan.code || "",
    display_name: plan.display_name || "",
    tier: plan.tier || "",
    price: (plan.price_cents / 100).toString(),
    currency: plan.currency || "BDT",
    duration_days: plan.duration_days?.toString() || "",
    product_cap: plan.product_cap?.toString() || "",
    message_cap: plan.message_cap?.toString() || "",
    description: plan.description || "",
    features: featuresToText(plan.features),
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
    if (!form.tier)                { setError("Please select a tier.");     return; }
    const price_cents = parsePriceToCents(form.price);
    if (price_cents < 0)           { setError("Price must be 0 or more.");  return; }
    const duration_days = parseInt(form.duration_days, 10);
    if (!duration_days || duration_days < 1) { setError("Duration must be at least 1 day."); return; }
    const product_cap = parseInt(form.product_cap, 10);
    if (!product_cap || product_cap < 1)     { setError("Product limit must be at least 1."); return; }
    const message_cap = parseInt(form.message_cap, 10);
    if (!message_cap || message_cap < 1)     { setError("Message limit must be at least 1."); return; }
    setLoading(true);
    try {
      const payload = {};
      const newFeatures = featuresToArray(form.features);
      const origFeatures = plan.features || [];
      const featuresChanged =
        newFeatures.length !== origFeatures.length ||
        newFeatures.some((v, i) => v !== origFeatures[i]);
      if (form.display_name !== plan.display_name) payload.display_name = form.display_name;
      if (form.tier          !== plan.tier)        payload.tier = form.tier;
      if (price_cents        !== plan.price_cents) payload.price_cents = price_cents;
      if (form.currency      !== plan.currency)    payload.currency = form.currency;
      if (duration_days      !== plan.duration_days) payload.duration_days = duration_days;
      if (product_cap        !== plan.product_cap) payload.product_cap = product_cap;
      if (message_cap        !== plan.message_cap) payload.message_cap = message_cap;
      if ((form.description || "") !== (plan.description || "")) payload.description = form.description || null;
      if (featuresChanged)                         payload.features = newFeatures;
      if (form.is_active     !== plan.is_active)   payload.is_active = form.is_active;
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
      <div className="relative z-10 w-full max-w-2xl mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Edit Plan</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Plan Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-5 overflow-y-auto">
          {loading && (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-5 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          {data && (
            <>
              {/* Header block */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{data.display_name}</h3>
                    <TierBadge tier={data.tier} />
                    <Badge active={data.is_active} />
                  </div>
                  <code className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded">
                    {data.code}
                  </code>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-2xl font-bold text-gray-800 dark:text-white/90">
                    {fmtPrice(data.price_cents, data.currency)}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    per {data.duration_days} {data.duration_days === 1 ? "day" : "days"}
                  </p>
                </div>
              </div>

              {/* Description */}
              {data.description && (
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                  {data.description}
                </p>
              )}

              {/* Limits grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                  <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Product Limit</p>
                  <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{fmtNumber(data.product_cap)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">products</p>
                </div>
                <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                  <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Message Limit</p>
                  <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{fmtNumber(data.message_cap)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">per cycle (soft ceiling)</p>
                </div>
              </div>

              {/* Features */}
              <div>
                <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">
                  What's Included
                </p>
                {Array.isArray(data.features) && data.features.length > 0 ? (
                  <ul className="space-y-2">
                    {data.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <svg className="w-4 h-4 shrink-0 mt-0.5 text-brand-500" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm italic text-gray-400 dark:text-gray-500">No features listed.</p>
                )}
              </div>

              {/* Footer meta */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                Created {fmtDate(data.created_at)}
              </div>
            </>
          )}
        </div>
        <div className="px-6 pb-5 pt-3 border-t border-gray-100 dark:border-gray-800">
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

  const tableCols = ["Name", "Tier", "Price", "Products", "Messages/mo", "Duration", "Status", "Actions"];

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
                  {tableCols.map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={tableCols.length} rows={5} />
                ) : plans.length === 0 ? (
                  <tr>
                    <td colSpan={tableCols.length} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search ? `No plans match "${search}".` : 'No plans yet. Click "Add Plan" to create one.'}
                    </td>
                  </tr>
                ) : (
                  plans.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4 sm:px-6">
                        <div>
                          <span className="text-sm font-medium text-gray-800 dark:text-white/90">{p.display_name}</span>
                          <code className="block text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">{p.code}</code>
                        </div>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <TierBadge tier={p.tier} />
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                          {fmtPrice(p.price_cents, p.currency)}
                        </span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-700 dark:text-gray-300">{fmtNumber(p.product_cap)}</span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-700 dark:text-gray-300">{fmtNumber(p.message_cap)}</span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {p.duration_days} {p.duration_days === 1 ? "day" : "days"}
                        </span>
                      </td>
                      <td className="px-5 py-4 sm:px-6"><Badge active={p.is_active} /></td>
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
