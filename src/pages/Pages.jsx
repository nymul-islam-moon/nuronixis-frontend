import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import {
  fetchPage,
  fetchPages,
  fetchCustomers,
  fetchPlans,
  registerPage,
  connectPageMeta,
  activatePage,
  deactivatePage,
  deletePage,
  enablePageLlm,
  disablePageLlm,
  fetchPageTokenInfo,
  fetchPageSubscriptions,
  createSubscription,
  cancelSubscription,
  adjustSubscriptionDays,
  updateSubscriptionPayment,
  uploadProductsCSV,
  fetchUploadStatus,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

/* ── Helpers ── */
function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Returns the first failing LLM gate condition, or null if all clear. */
function getLlmBlocker(page) {
  if (!page.customer_is_active)   return "Customer account is inactive";
  if (!page.is_active)            return "Page is inactive";
  if (!page.is_meta_connected)    return "Meta is not connected";
  if (!page.llm_remaining_days)   return "No active subscription (0 days remaining)";
  if (!page.products_count)       return "No products uploaded";
  if (!page.llm_enabled)          return "LLM is toggled off by admin";
  return null;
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

/* ── Meta connection badge ── */
function MetaBadge({ connected }) {
  return connected ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
      Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
      Pending
    </span>
  );
}

/* ── Active badge ── */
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
function SkeletonRows({ cols = 8, rows = 5 }) {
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

/* ── Text input field ── */
function Field({ label, type = "text", value, onChange, placeholder, required, hint }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
      />
      {hint && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}

/* ── Numeric text field ── */
function NumField({ label, value, onChange, placeholder, hint, decimal }) {
  function handleKey(e) {
    const allowed = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"];
    if (allowed.includes(e.key)) return;
    if (decimal && e.key === "." && !e.currentTarget.value.includes(".")) return;
    if (!/^\d$/.test(e.key)) e.preventDefault();
  }
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">{label}</label>
      <input
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        value={value}
        onChange={onChange}
        onKeyDown={handleKey}
        placeholder={placeholder}
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
      />
      {hint && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}

/* ── Customer combobox (search-inside dropdown) ── */
function CustomerCombobox({ customers, loading, error, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = customers.find((c) => c.id === value);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return !q || c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q);
  });

  function pick(id) {
    onChange(id);
    setOpen(false);
    setSearch("");
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-11 w-full items-center justify-between rounded-lg border px-4 text-sm transition-colors
          ${open ? "border-brand-300 ring-3 ring-brand-500/10 dark:border-brand-800" : "border-gray-300 dark:border-gray-700"}
          bg-white dark:bg-gray-900 text-left`}
      >
        {loading ? (
          <span className="text-gray-400 dark:text-gray-500">Loading customers…</span>
        ) : selected ? (
          <span className="text-gray-800 dark:text-white/90">
            <span className="font-medium">{selected.name}</span>
            <span className="text-gray-400 dark:text-gray-500 ml-2 text-xs">{selected.email}</span>
          </span>
        ) : (
          <span className="text-gray-400 dark:text-gray-500">Select a customer…</span>
        )}
        <svg className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900 shadow-lg overflow-hidden">
          {/* Search inside dropdown */}
          <div className="p-2 border-b border-gray-100 dark:border-gray-800">
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email…"
                autoFocus
                autoComplete="off"
                className="h-8 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3 text-xs text-gray-800 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-brand-300 dark:focus:border-brand-800"
              />
            </div>
          </div>
          {/* Options list */}
          <ul className="max-h-48 overflow-y-auto py-1">
            {error ? (
              <li className="px-4 py-2.5 text-xs text-red-500">{error}</li>
            ) : filtered.length === 0 ? (
              <li className="px-4 py-2.5 text-xs text-gray-400 dark:text-gray-500">
                {search ? `No customers match "${search}".` : "No customers found."}
              </li>
            ) : (
              filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => pick(c.id)}
                    className={`w-full px-4 py-2.5 text-left text-sm transition-colors
                      hover:bg-brand-50 dark:hover:bg-brand-500/10
                      ${value === c.id ? "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400" : "text-gray-800 dark:text-white/90"}`}
                  >
                    <span className="font-medium">{c.name}</span>
                    <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">{c.email}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ── Register Page Modal ── */
function RegisterModal({ onClose, onRegistered }) {
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState("");

  // page_username is auto-generated by the backend on register and returned
  // in the response — it is intentionally NOT collected on the form.
  const [form, setForm] = useState({
    customer_id: "",
    page_password: "",
    business_address: "",
    delivery_charge_default: "",
    delivery_area_overrides: [],
    max_delivery_days: "",
    return_policy: "",
    cod_enabled: false,
  });
  const [showBizInfo, setShowBizInfo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function addOverride() {
    setForm((f) => ({ ...f, delivery_area_overrides: [...f.delivery_area_overrides, { area: "", charge: "" }] }));
  }
  function removeOverride(i) {
    setForm((f) => ({ ...f, delivery_area_overrides: f.delivery_area_overrides.filter((_, idx) => idx !== i) }));
  }
  function setOverride(i, key, val) {
    setForm((f) => {
      const overrides = [...f.delivery_area_overrides];
      overrides[i] = { ...overrides[i], [key]: val };
      return { ...f, delivery_area_overrides: overrides };
    });
  }

  useEffect(() => {
    fetchCustomers({ limit: 100 })
      .then((r) => setCustomers(r.items ?? []))
      .catch((err) => setCustomersError(err.message || "Failed to load customers."))
      .finally(() => setCustomersLoading(false));
  }, []);

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.customer_id) { setError("Please select a customer."); return; }
    setError("");
    setLoading(true);
    try {
      const payload = {
        page_password: form.page_password,
      };
      if (form.business_address) payload.business_address = form.business_address;
      if (form.delivery_charge_default) payload.delivery_charge_default = parseFloat(form.delivery_charge_default);
      const validOverrides = form.delivery_area_overrides.filter((o) => o.area.trim() && o.charge !== "");
      if (validOverrides.length > 0) payload.delivery_area_overrides = validOverrides.map((o) => ({ area: o.area.trim(), charge: parseFloat(o.charge) }));
      if (form.max_delivery_days) payload.max_delivery_days = parseInt(form.max_delivery_days, 10);
      if (form.return_policy) payload.return_policy = form.return_policy;
      if (form.cod_enabled) payload.cod_enabled = true;
      const result = await registerPage(form.customer_id, payload);
      onRegistered(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Register Page</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Connect Meta credentials after registration.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1">
          <form id="register-page-form" onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
            )}

            {/* Customer combobox */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Customer<span className="text-red-500 ml-0.5">*</span>
              </label>
              <CustomerCombobox
                customers={customers}
                loading={customersLoading}
                error={customersError}
                value={form.customer_id}
                onChange={(id) => setForm((f) => ({ ...f, customer_id: id }))}
              />
            </div>

            {/* Page identity */}
            <div className="pt-1 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Page Details</p>
              <div className="space-y-4">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  The page username is generated automatically after registration and shown on the credentials screen.
                </p>
                <Field label="Page Password" type="password" value={form.page_password} onChange={set("page_password")} placeholder="Min. 6 characters" required />
              </div>
            </div>

            {/* Optional business info (collapsible) */}
            <div className="border-t border-gray-100 dark:border-gray-800 pt-1">
              <button
                type="button"
                onClick={() => setShowBizInfo((v) => !v)}
                className="flex w-full items-center justify-between py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
              >
                <span>Business Info <span className="text-xs font-normal text-gray-400">(optional)</span></span>
                <svg className={`w-4 h-4 transition-transform ${showBizInfo ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
                </svg>
              </button>

              {showBizInfo && (
                <div className="mt-3 space-y-4">
                  <Field label="Business Address" value={form.business_address} onChange={set("business_address")} placeholder="Mirpur-10, Dhaka, Bangladesh" />
                  <NumField label="Default Delivery Charge (BDT)" decimal value={form.delivery_charge_default} onChange={set("delivery_charge_default")} placeholder="120" />

                  {/* Per-area delivery overrides */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-400">
                        Per-Area Charges <span className="text-xs font-normal text-gray-400">(optional)</span>
                      </label>
                      <button type="button" onClick={addOverride} className="text-xs font-medium text-brand-500 hover:text-brand-600 transition-colors">
                        + Add Area
                      </button>
                    </div>
                    {form.delivery_area_overrides.length === 0 ? (
                      <p className="text-xs text-gray-400 dark:text-gray-500 italic">No overrides — default charge applies everywhere.</p>
                    ) : (
                      <div className="space-y-2">
                        {form.delivery_area_overrides.map((row, i) => (
                          <div key={i} className="flex gap-2 items-center">
                            <input
                              type="text"
                              placeholder="Area (e.g. Dhaka)"
                              value={row.area}
                              onChange={(e) => setOverride(i, "area", e.target.value)}
                              className="flex-1 h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-2 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                            />
                            <input
                              type="number"
                              placeholder="BDT"
                              min="0"
                              value={row.charge}
                              onChange={(e) => setOverride(i, "charge", e.target.value)}
                              className="w-24 h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-2 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                            />
                            <button type="button" onClick={() => removeOverride(i)} className="flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <NumField label="Max Delivery Days" value={form.max_delivery_days} onChange={set("max_delivery_days")} placeholder="4" />
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Return Policy</label>
                    <textarea
                      value={form.return_policy}
                      onChange={set("return_policy")}
                      placeholder="Defective items can be returned within 3 days of delivery."
                      rows={3}
                      autoComplete="off"
                      className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 resize-none"
                    />
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.cod_enabled}
                      onChange={(e) => setForm((f) => ({ ...f, cod_enabled: e.target.checked }))}
                      className="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Cash on Delivery (COD) enabled</span>
                  </label>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button type="submit" form="register-page-form" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
            {loading ? "Registering…" : "Register Page"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Subscriptions Modal ── */
const PAYMENT_METHODS = ["cash", "bkash", "nagad", "bank_transfer", "other"];
function fmtMethod(m) {
  return { cash: "Cash", bkash: "bKash", nagad: "Nagad", bank_transfer: "Bank Transfer", other: "Other" }[m] ?? m ?? "—";
}
function fmtCents(c) {
  if (c == null) return "—";
  return "৳" + (c / 100).toLocaleString();
}
const SUB_STATUS = {
  active:    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  queued:    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  expired:   "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
  cancelled: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

function SubscriptionsModal({ page, onClose }) {
  const [subs, setSubs]               = useState([]);
  const [plans, setPlans]             = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError]     = useState("");

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ plan_id: "", amount: "", payment_method: "cash", payment_ref: "", payment_note: "" });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError]     = useState("");

  // Inline action panel: { subId, type: "days"|"payment", ...fields }
  const [panel, setPanel]         = useState(null);
  const [panelLoading, setPanelLoading] = useState(false);
  const [panelError, setPanelError]     = useState("");

  useEffect(() => {
    Promise.all([fetchPageSubscriptions(page.id), fetchPlans({ limit: 100, onlyActive: true })])
      .then(([subsData, plansData]) => {
        setSubs(Array.isArray(subsData) ? subsData : (subsData.items ?? []));
        setPlans(plansData.items ?? []);
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoadingData(false));
  }, [page.id]);

  const planMap = Object.fromEntries(plans.map((p) => [p.id, p]));

  function openPanel(type, sub) {
    setPanelError("");
    if (panel?.subId === sub.id && panel?.type === type) { setPanel(null); return; }
    setPanel(type === "days"
      ? { subId: sub.id, type, value: "" }
      : { subId: sub.id, type, method: sub.payment_method ?? "cash", ref: sub.payment_ref ?? "", note: sub.payment_note ?? "" }
    );
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!createForm.plan_id) { setCreateError("Select a plan."); return; }
    if (!createForm.amount)  { setCreateError("Enter amount paid."); return; }
    setCreateLoading(true); setCreateError("");
    try {
      const sub = await createSubscription(page.id, {
        plan_id: createForm.plan_id,
        amount_paid_cents: Math.round(parseFloat(createForm.amount) * 100),
        payment_method: createForm.payment_method,
        ...(createForm.payment_ref  ? { payment_ref:  createForm.payment_ref }  : {}),
        ...(createForm.payment_note ? { payment_note: createForm.payment_note } : {}),
      });
      setSubs((prev) => [...prev, sub]);
      setShowCreate(false);
      setCreateForm({ plan_id: "", amount: "", payment_method: "cash", payment_ref: "", payment_note: "" });
    } catch (err) { setCreateError(err.message); }
    finally { setCreateLoading(false); }
  }

  async function handleCancel(subId) {
    setPanelLoading(true); setPanelError("");
    try {
      const updated = await cancelSubscription(subId);
      setSubs((prev) => prev.map((s) => s.id === subId ? updated : s));
    } catch (err) { setPanelError(err.message); }
    finally { setPanelLoading(false); }
  }

  async function handleAdjust() {
    if (!panel?.value) return;
    setPanelLoading(true); setPanelError("");
    try {
      const updated = await adjustSubscriptionDays(panel.subId, parseInt(panel.value));
      setSubs((prev) => prev.map((s) => s.id === panel.subId ? updated : s));
      setPanel(null);
    } catch (err) { setPanelError(err.message); }
    finally { setPanelLoading(false); }
  }

  async function handleUpdatePayment() {
    setPanelLoading(true); setPanelError("");
    try {
      const updated = await updateSubscriptionPayment(panel.subId, {
        payment_method: panel.method,
        ...(panel.ref  ? { payment_ref:  panel.ref  } : {}),
        ...(panel.note ? { payment_note: panel.note } : {}),
      });
      setSubs((prev) => prev.map((s) => s.id === panel.subId ? updated : s));
      setPanel(null);
    } catch (err) { setPanelError(err.message); }
    finally { setPanelLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Subscriptions</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{page.page_name || page.page_username}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-3">
          {loadError  && <p className="text-sm text-red-500">{loadError}</p>}
          {panelError && <p className="text-sm text-red-500">{panelError}</p>}

          {loadingData ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
            </div>
          ) : subs.length === 0 ? (
            <p className="text-center text-sm text-gray-400 dark:text-gray-500 py-8">No subscriptions yet.</p>
          ) : subs.map((sub) => {
            const plan = planMap[sub.plan_id];
            const isPanel = panel?.subId === sub.id;
            return (
              <div key={sub.id} className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] overflow-hidden">
                {/* Row */}
                <div className="px-4 py-3 flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${SUB_STATUS[sub.status] ?? SUB_STATUS.expired}`}>
                        {sub.status}
                      </span>
                      <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                        {plan?.display_name ?? "—"}
                      </span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{sub.remaining_days} days left</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap text-xs text-gray-400 dark:text-gray-500">
                      <span>{fmtCents(sub.amount_paid_cents)}</span>
                      <span>·</span>
                      <span>{fmtMethod(sub.payment_method)}</span>
                      {sub.payment_ref  && <><span>·</span><span className="font-mono">{sub.payment_ref}</span></>}
                      {sub.payment_note && <><span>·</span><span className="italic">{sub.payment_note}</span></>}
                    </div>
                    <p className="text-xs text-gray-300 dark:text-gray-600 mt-0.5">Starts {fmtDate(sub.starts_at)}</p>
                  </div>
                  {/* Action buttons */}
                  <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
                    {(sub.status === "active" || sub.status === "queued") && (
                      <button
                        onClick={() => openPanel("days", sub)}
                        className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors"
                      >± Days</button>
                    )}
                    <button
                      onClick={() => openPanel("payment", sub)}
                      className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors"
                    >Payment</button>
                    {sub.status === "queued" && (
                      <button
                        onClick={() => handleCancel(sub.id)}
                        disabled={panelLoading}
                        className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      >Cancel</button>
                    )}
                  </div>
                </div>

                {/* Inline panel: Adjust Days */}
                {isPanel && panel.type === "days" && (
                  <div className="border-t border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center gap-3 flex-wrap">
                    <span className="text-xs text-gray-500 dark:text-gray-400">Adjustment (+ or −):</span>
                    <input
                      type="number"
                      placeholder="e.g. 5 or -2"
                      value={panel.value}
                      onChange={(e) => setPanel((p) => ({ ...p, value: e.target.value }))}
                      className="w-28 h-8 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90 focus:outline-none focus:border-brand-300"
                    />
                    <button
                      onClick={handleAdjust}
                      disabled={panelLoading || !panel.value}
                      className="h-8 px-3 text-xs font-medium rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50 transition-colors"
                    >{panelLoading ? "Saving…" : "Save"}</button>
                    <button onClick={() => setPanel(null)} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">Discard</button>
                  </div>
                )}

                {/* Inline panel: Update Payment */}
                {isPanel && panel.type === "payment" && (
                  <div className="border-t border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center gap-2 flex-wrap">
                    <select
                      value={panel.method}
                      onChange={(e) => setPanel((p) => ({ ...p, method: e.target.value }))}
                      className="h-8 rounded-lg border border-gray-300 bg-transparent px-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus:outline-none focus:border-brand-300"
                    >
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{fmtMethod(m)}</option>)}
                    </select>
                    <input
                      placeholder="Ref / Txn ID"
                      value={panel.ref}
                      onChange={(e) => setPanel((p) => ({ ...p, ref: e.target.value }))}
                      className="flex-1 min-w-[110px] h-8 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-brand-300"
                    />
                    <input
                      placeholder="Note"
                      value={panel.note}
                      onChange={(e) => setPanel((p) => ({ ...p, note: e.target.value }))}
                      className="flex-1 min-w-[110px] h-8 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-brand-300"
                    />
                    <button
                      onClick={handleUpdatePayment}
                      disabled={panelLoading}
                      className="h-8 px-3 text-xs font-medium rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50 transition-colors"
                    >{panelLoading ? "Saving…" : "Save"}</button>
                    <button onClick={() => setPanel(null)} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">Discard</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer: Add Subscription */}
        <div className="border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          {!showCreate ? (
            <div className="px-6 py-4">
              <button
                onClick={() => setShowCreate(true)}
                className="w-full h-11 rounded-xl border-2 border-dashed border-brand-300 dark:border-brand-800 text-brand-500 dark:text-brand-400 text-sm font-medium hover:bg-brand-50 dark:hover:bg-brand-500/5 transition-colors"
              >+ Add Subscription</button>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="px-6 py-5 space-y-3">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">New Subscription</p>
              {createError && <p className="text-xs text-red-500">{createError}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Plan <span className="text-red-500">*</span></label>
                  <select
                    value={createForm.plan_id}
                    onChange={(e) => setCreateForm((f) => ({ ...f, plan_id: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus:outline-none focus:border-brand-300"
                  >
                    <option value="">Select plan…</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.display_name} — ৳{(p.price_cents / 100).toLocaleString()} / {p.duration_days}d
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Amount Paid (BDT) <span className="text-red-500">*</span></label>
                  <input
                    type="number" min="1" step="0.01"
                    placeholder="e.g. 5000"
                    value={createForm.amount}
                    onChange={(e) => setCreateForm((f) => ({ ...f, amount: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-brand-300"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Payment Method <span className="text-red-500">*</span></label>
                  <select
                    value={createForm.payment_method}
                    onChange={(e) => setCreateForm((f) => ({ ...f, payment_method: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 focus:outline-none focus:border-brand-300"
                  >
                    {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{fmtMethod(m)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Ref / Txn ID</label>
                  <input
                    placeholder="Optional"
                    value={createForm.payment_ref}
                    onChange={(e) => setCreateForm((f) => ({ ...f, payment_ref: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-brand-300"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Note</label>
                <input
                  placeholder="Optional admin note"
                  value={createForm.payment_note}
                  onChange={(e) => setCreateForm((f) => ({ ...f, payment_note: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-brand-300"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowCreate(false); setCreateError(""); }}
                  className="flex-1 h-10 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors"
                >Cancel</button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 h-10 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors"
                >{createLoading ? "Adding…" : "Add Subscription"}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Connect Meta Modal ── */
function ConnectMetaModal({ page, onClose, onConnected }) {
  const [form, setForm] = useState({
    meta_app_id: "",
    meta_app_secret: "",
    meta_page_access_token: "",
    meta_webhook_verify_token: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await connectPageMeta(page.id, form);
      onConnected(result);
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
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Connect Meta</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              <span className="font-medium text-gray-600 dark:text-gray-300">{page.page_name || page.page_username}</span> — credentials verified live via Graph API.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
          )}
          <Field label="App ID" value={form.meta_app_id} onChange={set("meta_app_id")} placeholder="2125980824799903" required hint="Meta Developer App ID — App Settings → Basic." />
          <Field label="App Secret" value={form.meta_app_secret} onChange={set("meta_app_secret")} placeholder="141495fe04…" required hint="App Settings → Basic → App Secret." />
          <Field label="Page Access Token" value={form.meta_page_access_token} onChange={set("meta_page_access_token")} placeholder="EAAe…" required hint="Must be a Page token, not a User token." />
          <Field label="Webhook Verify Token" value={form.meta_webhook_verify_token} onChange={set("meta_webhook_verify_token")} placeholder="my_secret_verify_token" required hint="Any secret string you set in Meta webhook config." />

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors">
              {loading ? "Connecting…" : "Connect Meta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Upload Products Modal ── */
const REQUIRED_COLS = ["product_name", "category", "price", "stock", "description", "post_link"];

function UploadModal({ page, onClose, onDone }) {
  const [file, setFile]               = useState(null);
  const [dragOver, setDragOver]       = useState(false);
  const [uploading, setUploading]     = useState(false);
  const [job, setJob]                 = useState(null);
  const [valErr, setValErr]           = useState(null);  // { message, errors: [] }
  const [httpErr, setHttpErr]         = useState("");
  const pollRef                       = useRef(null);
  const inputRef                      = useRef(null);

  const busy = uploading || (job && (job.status === "pending" || job.status === "processing"));

  // Poll while job is in-flight
  useEffect(() => {
    if (!job || job.status === "done" || job.status === "failed") {
      clearInterval(pollRef.current);
      return;
    }
    pollRef.current = setInterval(async () => {
      try {
        const updated = await fetchUploadStatus(job.id);
        setJob(updated);
      } catch {
        // keep polling; transient error
      }
    }, 2000);
    return () => clearInterval(pollRef.current);
  }, [job?.id, job?.status]);

  function pickFile(f) {
    if (!f) return;
    setFile(f);
    setValErr(null);
    setHttpErr("");
    setJob(null);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) pickFile(f);
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setValErr(null);
    setHttpErr("");
    try {
      const result = await uploadProductsCSV(page.id, file);
      setJob({ id: result.job_id, status: "pending", total: result.total_rows, inserted: 0, skipped: null, error: null });
    } catch (err) {
      if (err.validation) setValErr(err.validation);
      else setHttpErr(err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    if (busy) return;
    if (job?.status === "done") onDone();
    onClose();
  }

  const pct = job?.total > 0 ? Math.round(((job.inserted ?? 0) / job.total) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Upload Products</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{page.page_name || page.page_username}</p>
          </div>
          <button onClick={handleClose} disabled={busy} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 disabled:opacity-30 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* Required columns info */}
          {!job && (
            <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Required CSV Columns</p>
              <div className="flex flex-wrap gap-1.5">
                {REQUIRED_COLS.map((c) => (
                  <span key={c} className="inline-block rounded-md bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-500/20 px-2 py-0.5 text-xs font-mono font-medium text-brand-600 dark:text-brand-400">{c}</span>
                ))}
                <span className="inline-block rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-0.5 text-xs font-mono font-medium text-gray-500 dark:text-gray-400">discount_price <span className="font-sans font-normal">(optional)</span></span>
              </div>
            </div>
          )}

          {/* HTTP / generic error */}
          {httpErr && (
            <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 px-4 py-3">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">{httpErr}</p>
            </div>
          )}

          {/* Validation errors */}
          {valErr && (
            <div className="rounded-xl border border-red-100 dark:border-red-500/20 bg-red-50 dark:bg-red-500/10 px-4 py-3 space-y-2">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                {valErr.invalid_row_count} row{valErr.invalid_row_count !== 1 ? "s" : ""} failed validation
              </p>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {valErr.errors.map((e, i) => (
                  <div key={i} className="text-xs text-red-500 dark:text-red-400">
                    <span className="font-medium">Row {e.row}{e.product_name ? ` — ${e.product_name}` : ""}:</span>{" "}
                    {e.issues.join(", ")}
                  </div>
                ))}
              </div>
              <button onClick={() => { setValErr(null); setFile(null); }} className="text-xs text-red-500 underline">Clear and try again</button>
            </div>
          )}

          {/* Job progress / result */}
          {job && !valErr && (
            <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-4 space-y-3">
              {/* Status header */}
              <div className="flex items-center gap-2">
                {(job.status === "pending" || job.status === "processing") && (
                  <svg className="w-4 h-4 text-brand-500 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {job.status === "done" && <span className="w-4 h-4 rounded-full bg-green-500 flex-shrink-0" />}
                {job.status === "failed" && <span className="w-4 h-4 rounded-full bg-red-500 flex-shrink-0" />}
                <p className="text-sm font-semibold text-gray-800 dark:text-white/90 capitalize">
                  {job.status === "pending" && "Queued — starting shortly…"}
                  {job.status === "processing" && `Processing ${job.inserted ?? 0} / ${job.total} rows…`}
                  {job.status === "done" && `Done — ${job.inserted} product${job.inserted !== 1 ? "s" : ""} added`}
                  {job.status === "failed" && "Upload failed"}
                </p>
              </div>

              {/* Progress bar */}
              {(job.status === "pending" || job.status === "processing") && (
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                  <div
                    className="bg-brand-500 h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}

              {/* Done detail */}
              {job.status === "done" && (
                <div className="flex gap-4 text-xs text-gray-500 dark:text-gray-400">
                  <span><span className="font-semibold text-green-600 dark:text-green-400">{job.inserted}</span> inserted</span>
                  {job.skipped > 0 && <span><span className="font-semibold text-amber-500">{job.skipped}</span> skipped (duplicates)</span>}
                </div>
              )}

              {/* Failed detail */}
              {job.status === "failed" && job.error && (
                <p className="text-xs text-red-500 dark:text-red-400">{job.error}</p>
              )}
            </div>
          )}

          {/* Drop zone */}
          {!job && !valErr && (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                dragOver
                  ? "border-brand-400 bg-brand-50 dark:bg-brand-500/10"
                  : "border-gray-200 dark:border-gray-700 hover:border-brand-300 dark:hover:border-brand-700"
              }`}
            >
              <input ref={inputRef} type="file" accept=".csv" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
              <svg className="mx-auto mb-3 w-8 h-8 text-gray-300 dark:text-gray-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
              </svg>
              {file ? (
                <p className="text-sm font-medium text-gray-700 dark:text-white/80">{file.name}</p>
              ) : (
                <>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Drop your CSV here, or click to browse</p>
                  <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Only .csv files accepted</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-3">
          {job?.status === "done" ? (
            <button
              onClick={handleClose}
              className="h-10 px-5 rounded-xl bg-green-500 text-white text-sm font-medium hover:bg-green-600 transition-colors"
            >Done</button>
          ) : job?.status === "failed" ? (
            <>
              <button onClick={() => { setJob(null); setFile(null); }} className="h-10 px-5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors">Try Again</button>
              <button onClick={handleClose} className="h-10 px-5 rounded-xl bg-gray-800 dark:bg-white/10 text-white text-sm font-medium hover:bg-gray-700 transition-colors">Close</button>
            </>
          ) : (
            <>
              <button onClick={handleClose} disabled={busy} className="h-10 px-5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04] disabled:opacity-40 transition-colors">Cancel</button>
              <button
                onClick={handleUpload}
                disabled={!file || busy}
                className="h-10 px-5 rounded-xl bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 disabled:opacity-40 transition-colors flex items-center gap-2"
              >
                {uploading && (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {uploading ? "Submitting…" : "Upload"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Delete Confirm Modal ── */
function DeleteModal({ page, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setError("");
    setLoading(true);
    try {
      await deletePage(page.id);
      onDeleted(page.id);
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
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Delete Page</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
          This will permanently delete <span className="font-medium text-gray-700 dark:text-gray-300">{page.page_name || page.page_username}</span> and all its subscriptions. This cannot be undone.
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

/* ── Page show modal ── */
function ShowModal({ pageId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tokenInfo, setTokenInfo] = useState(null);
  const [tokenChecking, setTokenChecking] = useState(false);
  const [tokenError, setTokenError] = useState("");

  useEffect(() => {
    fetchPage(pageId)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [pageId]);

  function handleCheckToken() {
    setTokenChecking(true);
    setTokenError("");
    setTokenInfo(null);
    fetchPageTokenInfo(pageId)
      .then(setTokenInfo)
      .catch((err) => setTokenError(err.message))
      .finally(() => setTokenChecking(false));
  }

  function fmtExpiry(info) {
    if (info.is_permanent) return "Never expires";
    if (!info.expires_at) return "Unknown";
    return new Date(info.expires_at * 1000).toLocaleDateString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
    });
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Page Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-3">
          {loading && (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-5 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          {data && (() => {
            const blocker = getLlmBlocker(data);
            return (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Page Name",    value: data.page_name || "—" },
                    { label: "Username",     value: data.page_username },
                    { label: "Meta Page ID", value: data.meta_page_id || "—" },
                    { label: "Meta",         value: data.is_meta_connected ? "Connected" : "Pending" },
                    { label: "Status",       value: data.is_active ? "Active" : "Inactive" },
                    { label: "LLM",          value: data.llm_enabled ? "Enabled" : "Disabled" },
                    { label: "Remaining",    value: data.llm_remaining_days != null ? `${data.llm_remaining_days} days` : "—" },
                    { label: "Products",     value: data.products_count ?? "—" },
                    { label: "Registered",   value: fmtDate(data.created_at) },
                  ].map(({ label, value }) => (
                    <div key={label} className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
                      <p className="text-sm font-medium text-gray-800 dark:text-white/90 break-all">{value}</p>
                    </div>
                  ))}
                </div>

                {/* LLM Status */}
                <div className="mt-4 rounded-xl border px-4 py-3 flex items-start gap-3
                  border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                  <div className={`mt-0.5 w-2.5 h-2.5 rounded-full flex-shrink-0 ${blocker ? "bg-amber-400" : "bg-green-500"}`} />
                  <div>
                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">LLM Status</p>
                    {blocker ? (
                      <p className="text-sm font-medium text-amber-600 dark:text-amber-400">Blocked: {blocker}</p>
                    ) : (
                      <p className="text-sm font-medium text-green-600 dark:text-green-400">Running</p>
                    )}
                  </div>
                </div>

                {/* Meta Token Info */}
                {data.is_meta_connected && (
                  <div className="mt-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">Meta Token</p>
                      <button
                        onClick={handleCheckToken}
                        disabled={tokenChecking}
                        className="text-xs font-medium px-3 py-1 rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-60 transition-colors"
                      >
                        {tokenChecking ? "Checking…" : "Check Token"}
                      </button>
                    </div>
                    {tokenError && (
                      <p className="text-xs text-red-500">{tokenError}</p>
                    )}
                    {tokenInfo && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                          {tokenInfo.type}
                        </span>
                        {tokenInfo.is_valid ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400">
                            Valid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400">
                            Expired / Invalid
                          </span>
                        )}
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                          tokenInfo.is_permanent
                            ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                        }`}>
                          {fmtExpiry(tokenInfo)}
                        </span>
                      </div>
                    )}
                    {!tokenInfo && !tokenChecking && !tokenError && (
                      <p className="text-xs text-gray-400 dark:text-gray-500">Press Check Token to inspect the stored token.</p>
                    )}
                  </div>
                )}
              </>
            );
          })()}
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

/* ── Main page ── */
export default function Pages() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [showTarget, setShowTarget] = useState(null);
  const [subTarget, setSubTarget] = useState(null);
  const [connectMetaTarget, setConnectMetaTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploadTarget, setUploadTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const { data: pagesData, isLoading, error } = useQuery({
    queryKey: ["pages"],
    queryFn: fetchPages,
  });
  useAuthGuard(error);

  const pages = pagesData?.items ?? [];
  const loading = isLoading;

  const filtered = pages.filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.page_name?.toLowerCase().includes(q) ||
      p.page_username?.toLowerCase().includes(q) ||
      p.customer_name?.toLowerCase().includes(q)
    );
  });

  const counts = {
    total: pages.length,
    connected: pages.filter((p) => p.is_meta_connected).length,
    pending: pages.filter((p) => !p.is_meta_connected).length,
  };

  function invalidate() { qc.invalidateQueries({ queryKey: ["pages"] }); }

  async function handleToggleActive(page) {
    setActionLoading(page.id);
    try {
      await (page.is_active ? deactivatePage(page.id) : activatePage(page.id));
      invalidate();
    } catch {
      // keep state
    } finally {
      setActionLoading(null);
    }
  }

  async function handleToggleLlm(page) {
    setActionLoading(page.id);
    try {
      await (page.llm_enabled ? disablePageLlm(page.id) : enablePageLlm(page.id));
      invalidate();
    } catch {
      // keep state
    } finally {
      setActionLoading(null);
    }
  }

  function onRegistered()        { setShowRegister(false); invalidate(); }
  function onMetaConnected()     { setConnectMetaTarget(null); invalidate(); }
  function onDeleted()           { setDeleteTarget(null); invalidate(); }
  function onUploadDone()        { setUploadTarget(null); invalidate(); }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Pages</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Register and manage Facebook pages for your customers.</p>
          </div>
          <button
            onClick={() => setShowRegister(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Register Page
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Pages" value={counts.total} dot="bg-brand-500" loading={loading} />
          <StatCard label="Meta Connected" value={counts.connected} dot="bg-blue-500" loading={loading} />
          <StatCard label="Meta Pending" value={counts.pending} dot="bg-amber-400" loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Table header: title + search */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Page List
              {!loading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {filtered.length} {filtered.length === 1 ? "result" : "results"}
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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, username, customer…"
                autoComplete="off"
                className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          <div className="max-w-full overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Business", "Username", "Customer", "Meta", "Status", "Registered", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={7} rows={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search
                        ? `No pages match "${search}".`
                        : 'No pages yet. Click "Register Page" to add one.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      {/* Business name */}
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center">
                            <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253M3 12c0 .778.099 1.533.284 2.253" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90">{p.page_name || "—"}</p>
                          </div>
                        </div>
                      </td>
                      {/* Username */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-mono text-gray-600 dark:text-gray-300">{p.page_username}</span>
                      </td>
                      {/* Customer */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{p.customer_name || "—"}</span>
                      </td>
                      {/* Meta status */}
                      <td className="px-5 py-4 sm:px-6">
                        <MetaBadge connected={p.is_meta_connected} />
                      </td>
                      {/* Active status */}
                      <td className="px-5 py-4 sm:px-6">
                        <Badge active={p.is_active} />
                      </td>
                      {/* Date */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{fmtDate(p.created_at)}</span>
                      </td>
                      {/* Actions */}
                      <td className="px-5 py-4 sm:px-6">
                        <KebabMenu items={[
                          { label: "View Details",   onClick: () => setShowTarget(p) },
                          { label: "Subscriptions",  onClick: () => setSubTarget(p) },
                          { label: "Upload Products", onClick: () => setUploadTarget(p) },
                          "divider",
                          ...(!p.is_meta_connected ? [{ label: "Connect Meta", onClick: () => setConnectMetaTarget(p) }] : []),
                          { label: p.is_active ? "Deactivate" : "Activate", onClick: () => handleToggleActive(p), disabled: actionLoading === p.id },
                          {
                            label: p.llm_enabled ? "Disable LLM" : "Enable LLM",
                            onClick: () => handleToggleLlm(p),
                            disabled: actionLoading === p.id || (
                              !p.llm_enabled && !(
                                p.customer_is_active &&
                                p.is_active &&
                                p.is_meta_connected &&
                                p.llm_remaining_days > 0 &&
                                p.products_count > 0
                              )
                            ),
                          },
                          "divider",
                          { label: "Delete",         onClick: () => setDeleteTarget(p), danger: true },
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showTarget && <ShowModal pageId={showTarget.id} onClose={() => setShowTarget(null)} />}
      {subTarget && <SubscriptionsModal page={subTarget} onClose={() => setSubTarget(null)} />}
      {showRegister && <RegisterModal onClose={() => setShowRegister(false)} onRegistered={onRegistered} />}
      {connectMetaTarget && (
        <ConnectMetaModal
          page={connectMetaTarget}
          onClose={() => setConnectMetaTarget(null)}
          onConnected={onMetaConnected}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          page={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={onDeleted}
        />
      )}
      {uploadTarget && (
        <UploadModal
          page={uploadTarget}
          onClose={() => setUploadTarget(null)}
          onDone={onUploadDone}
        />
      )}
    </Layout>
  );
}
