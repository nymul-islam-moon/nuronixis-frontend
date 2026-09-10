import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getBusinessProfile, updateBusinessProfile, fetchBusinessTypes } from "../../api";
import { useDarkMode } from "../../context/DarkModeContext";
import Layout from "../../components/Layout";

// Ordered address fields — must mirror backend address_fields.py.
const ADDRESS_FIELDS = [
  { key: "district",       label: "District (জেলা)" },
  { key: "upazila",        label: "Upazila (উপজেলা)" },
  { key: "union_area",     label: "Area / Union (এলাকা)" },
  { key: "post_code",      label: "Post Code (পোস্ট কোড)" },
  { key: "street_address", label: "Street / House (রোড/বাড়ি)" },
  { key: "landmark",       label: "Landmark (ল্যান্ডমার্ক)" },
];
const DEFAULT_ADDRESS_FIELD_CONFIG = [
  { key: "district",       enabled: true,  required: true  },
  { key: "upazila",        enabled: true,  required: true  },
  { key: "union_area",     enabled: true,  required: false },
  { key: "post_code",      enabled: true,  required: false },
  { key: "street_address", enabled: true,  required: true  },
  { key: "landmark",       enabled: false, required: false },
];
function mergeAddressConfig(raw) {
  const byKey = new Map();
  (raw || []).forEach((it) => {
    if (it && it.key) byKey.set(it.key, { ...it, enabled: !!it.enabled, required: !!it.required });
  });
  return DEFAULT_ADDRESS_FIELD_CONFIG.map(
    (def) => byKey.get(def.key) || { ...def }
  );
}

export default function BusinessProfileForm({ isRequired = false }) {
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useDarkMode();

  useEffect(() => {
    const pageToken = localStorage.getItem("page_token");
    if (!pageToken) {
      navigate("/page/login", { replace: true });
    }
  }, [navigate]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [businessTypeOptions, setBusinessTypeOptions] = useState([]);

  const [formData, setFormData] = useState({
    business_address: "",
    contact_phone: "",
    delivery_charge_default: "",
    max_delivery_days: "",
    return_policy: "",
    cod_enabled: false,
    accepted_payment_methods: [],
    delivery_area_overrides: [],
    restock_eta_days: "",
    delivery_weight_tiers: [],
    backorder_enabled: false,
    backorder_extra_days: 7,
    business_types: [],
    address_field_config: DEFAULT_ADDRESS_FIELD_CONFIG,
  });

  const [paymentMethod, setPaymentMethod] = useState({ method: "", number: "" });
  const [areaOverride, setAreaOverride] = useState({ area: "", charge: "" });
  const [weightTier, setWeightTier] = useState({ max_kg: "", charge: "" });
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  useEffect(() => {
    loadAll();
  }, [isRequired]);

  async function loadAll() {
    setIsLoadingProfile(true);
    try {
      const types = await fetchBusinessTypes().catch(() => []);
      setBusinessTypeOptions(Array.isArray(types) ? types : []);

      const profile = await getBusinessProfile();
      if (profile) {
        const d = profile.profile ?? profile;
        setFormData({
          business_address: d.business_address || "",
          contact_phone: d.contact_phone || "",
          delivery_charge_default: d.delivery_charge_default ?? "",
          max_delivery_days: d.max_delivery_days ?? "",
          return_policy: d.return_policy || "",
          cod_enabled: !!d.cod_enabled,
          accepted_payment_methods: d.accepted_payment_methods || [],
          delivery_area_overrides: d.delivery_area_overrides || [],
          restock_eta_days: d.restock_eta_days ?? "",
          delivery_weight_tiers: d.delivery_weight_tiers || [],
          backorder_enabled: !!d.backorder_enabled,
          backorder_extra_days: d.backorder_extra_days ?? 7,
          business_types: d.business_types || [],
          address_field_config: mergeAddressConfig(d.address_field_config),
        });
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
      if (err.message === "UNAUTHORIZED") {
        localStorage.removeItem("page_token");
        localStorage.removeItem("page_username");
        localStorage.removeItem("page_name");
        localStorage.removeItem("page_business_complete");
        navigate("/page/login", { replace: true });
      } else {
        setError("Failed to load profile data. Please refresh the page.");
      }
    } finally {
      setIsLoadingProfile(false);
    }
  }

  function handleInputChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setError("");
  }

  function toggleBusinessType(key) {
    setFormData((prev) => {
      const selected = prev.business_types.includes(key)
        ? prev.business_types.filter((k) => k !== key)
        : [...prev.business_types, key];
      return { ...prev, business_types: selected };
    });
    setError("");
  }

  function handleAddPaymentMethod() {
    if (!paymentMethod.method || !paymentMethod.number) {
      setError("Please enter both method and account number.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      accepted_payment_methods: [
        ...prev.accepted_payment_methods,
        { method: paymentMethod.method.trim(), number: paymentMethod.number.trim() },
      ],
    }));
    setPaymentMethod({ method: "", number: "" });
  }

  function handleRemovePaymentMethod(index) {
    setFormData((prev) => ({
      ...prev,
      accepted_payment_methods: prev.accepted_payment_methods.filter(
        (_, i) => i !== index
      ),
    }));
  }

  function handleAddAreaOverride() {
    if (!areaOverride.area || !areaOverride.charge) {
      setError("Please enter both area name and delivery charge.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      delivery_area_overrides: [
        ...prev.delivery_area_overrides,
        { area: areaOverride.area.trim(), charge: parseFloat(areaOverride.charge) },
      ],
    }));
    setAreaOverride({ area: "", charge: "" });
  }

  function toggleAddressField(key, prop) {
    setFormData((prev) => {
      const next = prev.address_field_config.map((item) => {
        if (item.key !== key) return item;
        const updated = { ...item, [prop]: !item[prop] };
        // required ⇒ enabled (invariant matches backend)
        if (prop === "required" && updated.required) updated.enabled = true;
        if (prop === "enabled" && !updated.enabled) updated.required = false;
        return updated;
      });
      return { ...prev, address_field_config: next };
    });
    setError("");
  }

  function handleRemoveAreaOverride(index) {
    setFormData((prev) => ({
      ...prev,
      delivery_area_overrides: prev.delivery_area_overrides.filter(
        (_, i) => i !== index
      ),
    }));
  }

  function handleAddWeightTier() {
    if (weightTier.charge === "" || Number(weightTier.charge) < 0) {
      setError("Weight tier needs a valid charge.");
      return;
    }
    const max_kg = weightTier.max_kg === "" ? null : Number(weightTier.max_kg);
    if (max_kg !== null && (!Number.isFinite(max_kg) || max_kg <= 0)) {
      setError("Max kg must be > 0, or leave blank for the top tier.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      delivery_weight_tiers: [
        ...prev.delivery_weight_tiers,
        { max_kg, charge: Number(weightTier.charge) },
      ].sort((a, b) => {
        if (a.max_kg === null) return 1;
        if (b.max_kg === null) return -1;
        return a.max_kg - b.max_kg;
      }),
    }));
    setWeightTier({ max_kg: "", charge: "" });
  }

  function handleRemoveWeightTier(index) {
    setFormData((prev) => ({
      ...prev,
      delivery_weight_tiers: prev.delivery_weight_tiers.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !formData.business_address ||
      !formData.delivery_charge_default ||
      !formData.max_delivery_days ||
      !formData.return_policy ||
      formData.accepted_payment_methods.length === 0
    ) {
      setError("Please fill in all required fields and add at least one payment method.");
      return;
    }

    if (formData.business_types.length === 0) {
      setError("Please select at least one business type.");
      return;
    }

    if (!formData.address_field_config.some((f) => f.enabled)) {
      setError("Enable at least one address field for the checkout form.");
      return;
    }

    if (formData.contact_phone && !/^\d{11}$/.test(formData.contact_phone.trim())) {
      setError("Contact phone must be exactly 11 digits.");
      return;
    }

    setLoading(true);
    try {
      await updateBusinessProfile({
        business_address: formData.business_address,
        contact_phone: formData.contact_phone || null,
        delivery_charge_default: parseFloat(formData.delivery_charge_default),
        max_delivery_days: parseInt(formData.max_delivery_days),
        return_policy: formData.return_policy,
        cod_enabled: formData.cod_enabled,
        accepted_payment_methods: formData.accepted_payment_methods,
        delivery_area_overrides:
          formData.delivery_area_overrides.length > 0
            ? formData.delivery_area_overrides
            : undefined,
        restock_eta_days:
          formData.restock_eta_days === "" ? null : parseInt(formData.restock_eta_days),
        delivery_weight_tiers: formData.delivery_weight_tiers,
        backorder_enabled: !!formData.backorder_enabled,
        backorder_extra_days:
          formData.backorder_extra_days === "" ? 0 : parseInt(formData.backorder_extra_days),
        business_types: formData.business_types,
        address_field_config: formData.address_field_config,
      });
      localStorage.setItem("page_business_complete", "1");
      setSuccess("Profile saved successfully!");
      setTimeout(() => {
        navigate("/page/dashboard", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Failed to save profile.");
      setLoading(false);
    }
  }

  if (!isRequired) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto pb-12">
          {/* Header Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-2xl mb-8">
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3 py-1 text-xs font-semibold text-brand-300 border border-brand-500/30 mb-3">
                Store Settings
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">Business Information</h1>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Update your business details, delivery options, and payment methods to ensure smooth store operations.
              </p>
            </div>
          </div>

          {renderForm()}
        </div>
      </Layout>
    );
  }

  function renderForm() {
    return (
      <div className="space-y-6">
        {/* Status Alerts */}
        {isLoadingProfile && (
          <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/80 dark:bg-blue-950/30 p-4 text-sm text-blue-700 dark:text-blue-300 flex items-center gap-3 shadow-sm">
            <svg className="animate-spin h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="font-medium">Loading profile data...</span>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/90 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-center gap-3 shadow-sm">
            <svg className="w-5 h-5 text-rose-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="font-medium">{error}</span>
          </div>
        )}

        {success && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/90 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-3 shadow-sm">
            <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section: Business Type */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden transition-all">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/20">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
                Business Category <span className="text-rose-500">*</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Select all categories that describe what your business sells. This helps train your automated assistant.
              </p>
            </div>
            <div className="p-6">
              {businessTypeOptions.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-slate-400 py-4">
                  <div className="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
                  Loading business categories…
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {businessTypeOptions.map((type) => {
                    const selected = formData.business_types.includes(type.key);
                    return (
                      <button
                        key={type.key}
                        type="button"
                        onClick={() => toggleBusinessType(type.key)}
                        className={`group relative flex items-center gap-2.5 px-4 py-3 rounded-2xl border text-sm font-semibold transition-all duration-200 text-left ${
                          selected
                            ? "border-brand-500/80 bg-brand-500/10 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20 shadow-sm"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <span className="text-lg leading-none transition-transform group-hover:scale-110">{type.emoji}</span>
                        <span className="truncate">{type.label_en}</span>
                        {selected && (
                          <span className="ml-auto flex-shrink-0 p-1 rounded-full bg-brand-500 text-white">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {formData.business_types.length > 0 && (
                <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                  {formData.business_types.length} category{formData.business_types.length !== 1 ? "ies" : ""} selected
                </div>
              )}
            </div>
          </div>

          {/* Section: Location & Delivery */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/20">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                Location & Delivery Settings
              </h2>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Business Address <span className="text-rose-500">*</span>
                </label>
                <textarea
                  autoComplete="off"
                  name="business_address"
                  value={formData.business_address}
                  onChange={handleInputChange}
                  rows="2"
                  placeholder="e.g., House 12, Road 5, Block B, Mirpur, Dhaka"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Contact Phone (shown to customers)
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="contact_phone"
                  value={formData.contact_phone}
                  onChange={handleInputChange}
                  maxLength={11}
                  placeholder="e.g., 01712345678"
                  className="w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                />
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  This number is included in the order-approval message so customers can call for order queries. Leave blank to omit it.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Default Delivery Charge (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input autoComplete="off"
                      type="number"
                      name="delivery_charge_default"
                      value={formData.delivery_charge_default}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      placeholder="60"
                      className="w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 pr-12 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">BDT</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Max Delivery Time <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input autoComplete="off"
                      type="number"
                      name="max_delivery_days"
                      value={formData.max_delivery_days}
                      onChange={handleInputChange}
                      min="1"
                      placeholder="3"
                      className="w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 pr-14 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Days</span>
                  </div>
                </div>
              </div>

              {/* Area-specific delivery charges */}
              {formData.delivery_area_overrides.length > 0 && (
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Area-Specific Overrides ({formData.delivery_area_overrides.length})
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {formData.delivery_area_overrides.map((override, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3.5 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/50 dark:bg-indigo-950/20 text-slate-800 dark:text-white"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold capitalize truncate">{override.area}</p>
                          <p className="text-xs text-brand-600 dark:text-brand-400 font-extrabold mt-0.5">
                            {override.charge} BDT
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAreaOverride(index)}
                          className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 rounded-xl transition-colors"
                          title="Remove override"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add area override form */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3">
                  Custom Area Rate Overrides
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input autoComplete="off"
                    type="text"
                    value={areaOverride.area}
                    onChange={(e) =>
                      setAreaOverride({ ...areaOverride, area: e.target.value })
                    }
                    placeholder="Area name (e.g., Outside Dhaka)"
                    className="flex-1 h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                  />
                  <div className="flex gap-2.5">
                    <input autoComplete="off"
                      type="number"
                      value={areaOverride.charge}
                      onChange={(e) =>
                        setAreaOverride({ ...areaOverride, charge: e.target.value })
                      }
                      placeholder="Charge"
                      step="0.01"
                      min="0"
                      className="w-28 h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddAreaOverride}
                      className="px-5 h-11 rounded-2xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-white transition-all shrink-0"
                    >
                      + Add Override
                    </button>
                  </div>
                </div>
              </div>

              {/* Restock ETA */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Restock ETA (days)
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  When a customer asks for an out-of-stock product, the bot replies with this number. Leave blank for a generic "we'll notify you" message.
                </p>
                <div className="relative w-40">
                  <input autoComplete="off"
                    type="number"
                    name="restock_eta_days"
                    value={formData.restock_eta_days}
                    onChange={handleInputChange}
                    min="1"
                    placeholder="7"
                    className="w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 pr-14 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Days</span>
                </div>
              </div>

              {/* Weight-based delivery tiers */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Weight-Based Delivery Charge
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  Added on top of the area charge based on total order weight. Leave "Max Kg" blank for the top open-ended tier (applies to any order heavier than the previous tier).
                </p>
                {formData.delivery_weight_tiers.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                    {formData.delivery_weight_tiers.map((tier, index) => {
                      const prevMax = index > 0 ? formData.delivery_weight_tiers[index - 1].max_kg : 0;
                      const rangeLabel =
                        tier.max_kg === null
                          ? `≥ ${prevMax}kg`
                          : index === 0
                            ? `< ${tier.max_kg}kg`
                            : `${prevMax}kg ≤ w < ${tier.max_kg}kg`;
                      return (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-slate-800 dark:text-white"
                      >
                        <div>
                          <p className="text-xs font-bold">
                            {rangeLabel}
                          </p>
                          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-extrabold mt-0.5">
                            + {tier.charge} BDT
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveWeightTier(index)}
                          className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 rounded-xl transition-colors"
                          title="Remove tier"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input autoComplete="off"
                    type="number"
                    value={weightTier.max_kg}
                    onChange={(e) => setWeightTier({ ...weightTier, max_kg: e.target.value })}
                    placeholder="Max kg (blank = top tier)"
                    step="0.1"
                    min="0"
                    className="flex-1 h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <div className="flex gap-2.5">
                    <input autoComplete="off"
                      type="number"
                      value={weightTier.charge}
                      onChange={(e) => setWeightTier({ ...weightTier, charge: e.target.value })}
                      placeholder="Charge"
                      step="0.01"
                      min="0"
                      className="w-28 h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddWeightTier}
                      className="px-5 h-11 rounded-2xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-white transition-all shrink-0"
                    >
                      + Add Tier
                    </button>
                  </div>
                </div>
              </div>

              {/* Backorder */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Backorder
                    </label>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      When a customer orders more than available stock, split into a normal line for the available quantity plus a preorder line for the excess. Off means those orders are refused with a "reduce quantity" reply.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, backorder_enabled: !formData.backorder_enabled })}
                    className="relative shrink-0"
                    title={formData.backorder_enabled ? "Disable backorder" : "Enable backorder"}
                  >
                    <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
                      formData.backorder_enabled ? "bg-brand-500" : "bg-slate-200 dark:bg-slate-700"
                    }`} />
                    <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                      formData.backorder_enabled ? "translate-x-7" : "translate-x-0"
                    }`} />
                  </button>
                </div>

                {formData.backorder_enabled && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                      Extra days on top of max delivery time
                    </label>
                    <div className="relative w-40">
                      <input autoComplete="off"
                        type="number"
                        name="backorder_extra_days"
                        value={formData.backorder_extra_days}
                        onChange={handleInputChange}
                        min="0"
                        placeholder="7"
                        className="w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 pr-14 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Days</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Preorder ETA quoted to the customer = max delivery time + this.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section: Customer Address Fields */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/20">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                Customer Address Fields
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Choose which address fields customers must fill in the checkout form on Messenger. Enable only what you need to deliver.
              </p>
            </div>
            <div className="p-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-900/40 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3 text-left">Field</th>
                      <th className="px-4 py-3 text-center w-32">Enabled</th>
                      <th className="px-4 py-3 text-center w-32">Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ADDRESS_FIELDS.map((f) => {
                      const cfg = formData.address_field_config.find((c) => c.key === f.key) ||
                        { enabled: false, required: false };
                      return (
                        <tr key={f.key} className="text-slate-800 dark:text-slate-200">
                          <td className="px-4 py-3 font-semibold">{f.label}</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={cfg.enabled}
                              onChange={() => toggleAddressField(f.key, "enabled")}
                              className="w-5 h-5 rounded-lg border-slate-300 text-brand-500 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={cfg.required}
                              onChange={() => toggleAddressField(f.key, "required")}
                              className="w-5 h-5 rounded-lg border-slate-300 text-brand-500 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Ticking Required will also enable the field automatically.
              </p>
            </div>
          </div>

          {/* Section: Return Policy */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/20">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                Return & Exchange Policy <span className="text-rose-500">*</span>
              </h2>
            </div>
            <div className="p-6">
              <textarea
                autoComplete="off"
                name="return_policy"
                value={formData.return_policy}
                onChange={handleInputChange}
                rows="3"
                placeholder="Describe your return window and conditions (e.g., Returns accepted within 7 days in original condition)."
                className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all resize-none"
              />
            </div>
          </div>

          {/* Section: Payment Methods */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/20">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h4m4 0h4M7 19h10a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                Accepted Payment Channels <span className="text-rose-500">*</span>
              </h2>
            </div>
            <div className="p-6 space-y-5">
              {formData.accepted_payment_methods.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {formData.accepted_payment_methods.map((method, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-slate-900 dark:text-white"
                    >
                      <div className="min-w-0">
                        <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-md mb-0.5">
                          {method.method}
                        </span>
                        <p className="text-xs font-mono font-bold truncate">{method.number}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePaymentMethod(index)}
                        className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 rounded-xl transition-colors"
                        title="Remove method"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add payment method */}
              <div className="pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3">
                  {formData.accepted_payment_methods.length > 0 ? "Add Another Payment Channel" : "Add Payment Method *"}
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input autoComplete="off"
                    type="text"
                    value={paymentMethod.method}
                    onChange={(e) =>
                      setPaymentMethod({ ...paymentMethod, method: e.target.value })
                    }
                    placeholder="Channel (e.g., bKash, Nagad, Bank)"
                    className="h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                  />
                  <input autoComplete="off"
                    type="text"
                    value={paymentMethod.number}
                    onChange={(e) =>
                      setPaymentMethod({ ...paymentMethod, number: e.target.value })
                    }
                    placeholder="Account No / Phone (e.g., 01700000000)"
                    className="h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddPaymentMethod}
                  className="mt-3 w-full h-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-brand-600 transition-all flex items-center justify-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Payment Method to List
                </button>
              </div>
            </div>
          </div>

          {/* Section: Additional Options */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-xl shadow-slate-200/40 dark:shadow-none">
            <label className="flex items-center gap-4 cursor-pointer group">
              <input autoComplete="off"
                type="checkbox"
                name="cod_enabled"
                checked={formData.cod_enabled}
                onChange={handleInputChange}
                className="w-5 h-5 rounded-lg border-slate-300 text-brand-500 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800 transition-all"
              />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors">
                  Enable Cash on Delivery (COD)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Allow customers to make payment in cash upon order arrival
                </p>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-12 rounded-2xl bg-brand-500 hover:bg-brand-600 text-sm font-bold text-white shadow-lg shadow-brand-500/25 disabled:opacity-50 disabled:shadow-none transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Saving Details…
                </>
              ) : (
                "Save Business Information"
              )}
            </button>
            {!isRequired && (
              <button
                type="button"
                onClick={() => navigate("/page/dashboard", { replace: true })}
                className="h-12 px-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  // Required Onboarding Layout (Full page)
  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 pb-12 transition-colors">
      {/* Dark mode toggle */}
      <button
        type="button"
        onClick={toggleDark}
        className="fixed top-6 right-6 z-50 h-10 w-10 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur text-slate-600 dark:text-slate-300 shadow-lg flex items-center justify-center hover:scale-105 transition-all"
        aria-label="Toggle dark mode"
      >
        {dark ? "☀" : "☾"}
      </button>

      <div className="max-w-3xl mx-auto px-6 pt-12">
        <div className="mb-8 text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 px-3.5 py-1 text-xs font-extrabold text-brand-600 dark:text-brand-400 border border-brand-500/20 mb-3">
            Setup Required
          </span>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Complete Your Business Profile
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Set up your store preferences before unlocking your AI dashboard and automated order management.
          </p>
        </div>

        {renderForm()}
      </div>
    </div>
  );
}