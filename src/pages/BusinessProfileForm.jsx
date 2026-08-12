import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getBusinessProfile, updateBusinessProfile, fetchBusinessTypes } from "../api";
import { useDarkMode } from "../context/DarkModeContext";
import Layout from "../components/Layout";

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
    delivery_charge_default: "",
    max_delivery_days: "",
    return_policy: "",
    cod_enabled: false,
    accepted_payment_methods: [],
    delivery_area_overrides: [],
    business_types: [],
  });

  const [paymentMethod, setPaymentMethod] = useState({ method: "", number: "" });
  const [areaOverride, setAreaOverride] = useState({ area: "", charge: "" });
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  useEffect(() => {
    loadAll();
  }, [isRequired]);

  async function loadAll() {
    setIsLoadingProfile(true);
    try {
      // Fetch types first — no auth needed, always succeeds
      const types = await fetchBusinessTypes().catch(() => []);
      setBusinessTypeOptions(Array.isArray(types) ? types : []);

      // Profile fetch may throw UNAUTHORIZED — let it bubble to catch
      const profile = await getBusinessProfile();
      if (profile?.profile) {
        setFormData({
          business_address: profile.profile.business_address || "",
          delivery_charge_default: profile.profile.delivery_charge_default || "",
          max_delivery_days: profile.profile.max_delivery_days || "",
          return_policy: profile.profile.return_policy || "",
          cod_enabled: profile.profile.cod_enabled || false,
          accepted_payment_methods: profile.profile.accepted_payment_methods || [],
          delivery_area_overrides: profile.profile.delivery_area_overrides || [],
          business_types: profile.profile.business_types || [],
        });
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
      if (err.message === "UNAUTHORIZED") {
        localStorage.removeItem("page_token");
        localStorage.removeItem("page_username");
        localStorage.removeItem("page_name");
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

  function handleRemoveAreaOverride(index) {
    setFormData((prev) => ({
      ...prev,
      delivery_area_overrides: prev.delivery_area_overrides.filter(
        (_, i) => i !== index
      ),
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

    setLoading(true);
    try {
      await updateBusinessProfile({
        business_address: formData.business_address,
        delivery_charge_default: parseFloat(formData.delivery_charge_default),
        max_delivery_days: parseInt(formData.max_delivery_days),
        return_policy: formData.return_policy,
        cod_enabled: formData.cod_enabled,
        accepted_payment_methods: formData.accepted_payment_methods,
        delivery_area_overrides:
          formData.delivery_area_overrides.length > 0
            ? formData.delivery_area_overrides
            : undefined,
        business_types: formData.business_types,
      });
      setSuccess("Profile saved successfully!");
      setTimeout(() => {
        navigate("/page/dashboard", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Failed to save profile.");
    } finally {
      setLoading(false);
    }
  }

  if (!isRequired) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Business Information</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Update your business details, delivery options, and payment methods.
            </p>
          </div>

          {renderForm()}
        </div>
      </Layout>
    );
  }

  function renderForm() {
    return (
      <>
        {isLoadingProfile && (
          <div className="mb-6 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading profile data...
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-600 dark:bg-green-500/10 dark:text-green-400">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section: Business Type */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                Business Type<span className="text-red-500 ml-0.5">*</span>
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Select all categories that describe what your business sells. This helps customers understand your page.
              </p>
            </div>
            <div className="p-6">
              {businessTypeOptions.length === 0 ? (
                <div className="text-sm text-gray-400 dark:text-gray-500">Loading options…</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {businessTypeOptions.map((type) => {
                    const selected = formData.business_types.includes(type.key);
                    return (
                      <button
                        key={type.key}
                        type="button"
                        onClick={() => toggleBusinessType(type.key)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                          selected
                            ? "border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                            : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-transparent dark:text-gray-400 dark:hover:border-gray-600 dark:hover:bg-white/[0.03]"
                        }`}
                      >
                        <span className="text-base leading-none">{type.emoji}</span>
                        <span className="truncate">{type.label_en}</span>
                        {selected && (
                          <svg className="w-3.5 h-3.5 ml-auto flex-shrink-0 text-brand-600 dark:text-brand-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {formData.business_types.length > 0 && (
                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                  {formData.business_types.length} type{formData.business_types.length !== 1 ? "s" : ""} selected
                </p>
              )}
            </div>
          </div>

          {/* Section: Location & Delivery */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Location & Delivery
              </h2>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                  Business Address<span className="text-red-500 ml-0.5">*</span>
                </label>
                <textarea
                  name="business_address"
                  value={formData.business_address}
                  onChange={handleInputChange}
                  rows="2"
                  placeholder="123 Main Street, Dhaka, Bangladesh"
                  className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                    Default Delivery Charge (BDT)<span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <input
                    type="number"
                    name="delivery_charge_default"
                    value={formData.delivery_charge_default}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    placeholder="50"
                    className="w-full h-10 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                    Max Delivery Days<span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <input
                    type="number"
                    name="max_delivery_days"
                    value={formData.max_delivery_days}
                    onChange={handleInputChange}
                    min="1"
                    placeholder="7"
                    className="w-full h-10 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
              </div>

              {/* Area-specific delivery charges */}
              {formData.delivery_area_overrides.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-2">
                    Area-Specific Charges
                  </label>
                  <div className="space-y-2">
                    {formData.delivery_area_overrides.map((override, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 dark:text-white/90 truncate">
                            {override.area}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {override.charge} BDT
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAreaOverride(index)}
                          className="flex-shrink-0 p-1.5 hover:bg-red-100 dark:hover:bg-red-500/20 rounded transition-colors"
                        >
                          <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add area override */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                  Add Area-Specific Delivery Charge
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={areaOverride.area}
                    onChange={(e) =>
                      setAreaOverride({ ...areaOverride, area: e.target.value })
                    }
                    placeholder="e.g., Dhaka, Chittagong"
                    className="flex-1 h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[2px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                  />
                  <input
                    type="number"
                    value={areaOverride.charge}
                    onChange={(e) =>
                      setAreaOverride({ ...areaOverride, charge: e.target.value })
                    }
                    placeholder="BDT"
                    step="0.01"
                    min="0"
                    className="w-28 h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[2px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddAreaOverride}
                    className="px-4 h-9 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-400 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Return Policy */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Return Policy
              </h2>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                Return/Refund Policy<span className="text-red-500 ml-0.5">*</span>
              </label>
              <textarea
                name="return_policy"
                value={formData.return_policy}
                onChange={handleInputChange}
                rows="3"
                placeholder="e.g., Customers can return unopened items within 7 days for a full refund."
                className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 resize-none"
              />
            </div>
          </div>

          {/* Section: Payment Methods */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h4m4 0h4M7 19h10a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Payment Methods
              </h2>
            </div>
            <div className="p-6 space-y-4">
              {formData.accepted_payment_methods.length > 0 && (
                <div className="space-y-2">
                  {formData.accepted_payment_methods.map((method, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 dark:text-white/90 capitalize">
                          {method.method}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {method.number}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePaymentMethod(index)}
                        className="flex-shrink-0 p-1.5 hover:bg-red-100 dark:hover:bg-red-500/20 rounded transition-colors"
                      >
                        <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add payment method */}
              <div className={formData.accepted_payment_methods.length > 0 ? "pt-3 border-t border-gray-100 dark:border-gray-800" : ""}>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                  {formData.accepted_payment_methods.length > 0 ? "Add Another Payment Method" : "Add Payment Method*"}
                </p>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={paymentMethod.method}
                    onChange={(e) =>
                      setPaymentMethod({ ...paymentMethod, method: e.target.value })
                    }
                    placeholder="Method (e.g., Bkash, Nagad, Rocket, Card)"
                    className="w-full h-10 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                  <input
                    type="text"
                    value={paymentMethod.number}
                    onChange={(e) =>
                      setPaymentMethod({ ...paymentMethod, number: e.target.value })
                    }
                    placeholder="Account/Number (e.g., 017123456789)"
                    className="w-full h-10 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                  <button
                    type="button"
                    onClick={handleAddPaymentMethod}
                    className="w-full h-10 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    Add Payment Method
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Additional Options */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Options
              </h2>
            </div>
            <div className="p-6">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="cod_enabled"
                  checked={formData.cod_enabled}
                  onChange={handleInputChange}
                  className="w-5 h-5 rounded border-gray-300 text-brand-600 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800"
                />
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Enable Cash on Delivery (COD)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Allow customers to pay when items are delivered
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors"
            >
              {loading ? "Saving…" : "Save Business Information"}
            </button>
            {!isRequired && (
              <button
                type="button"
                onClick={() => navigate("/page/dashboard", { replace: true })}
                className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800/50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </>
    );
  }

  // For required flow (after login), show without layout wrapper
  return (
    <div className="relative min-h-screen bg-white dark:bg-gray-900 pb-8">
      <button
        type="button"
        onClick={toggleDark}
        className="absolute top-4 right-4 h-9 w-9 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 flex items-center justify-center"
        aria-label="Toggle dark mode"
      >
        {dark ? "☀" : "☾"}
      </button>

      <div className="flex flex-col justify-start min-h-screen px-6 py-8">
        <div className="w-full max-w-3xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white/90 tracking-tight">
              Complete Your Business Profile
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Set up your business details to start managing products and orders.
            </p>
          </div>

          {renderForm()}
        </div>
      </div>
    </div>
  );
}
