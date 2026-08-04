import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getBusinessProfile, updateBusinessProfile } from "../api";
import { useDarkMode } from "../context/DarkModeContext";

export default function BusinessProfileForm({ isRequired = false }) {
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useDarkMode();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    business_address: "",
    delivery_charge_default: "",
    max_delivery_days: "",
    return_policy: "",
    cod_enabled: false,
    accepted_payment_methods: [],
    delivery_area_overrides: [],
  });

  const [paymentMethod, setPaymentMethod] = useState({ method: "", number: "" });
  const [areaOverride, setAreaOverride] = useState({ area: "", charge: "" });

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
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
        });
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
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

  function handleAddPaymentMethod() {
    if (!paymentMethod.method || !paymentMethod.number) {
      setError("Please fill in both method and number.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      accepted_payment_methods: [
        ...prev.accepted_payment_methods,
        { ...paymentMethod },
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
      setError("Please fill in both area and charge.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      delivery_area_overrides: [
        ...prev.delivery_area_overrides,
        { area: areaOverride.area, charge: parseFloat(areaOverride.charge) },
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
      setError("Please fill in all required fields.");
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
      });
      setSuccess("✅ Business profile saved successfully!");
      setTimeout(() => {
        navigate("/page/dashboard", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Failed to save profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-white dark:bg-gray-900 pb-8">
      {/* Dark mode toggle */}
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
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white/90 tracking-tight">
              {isRequired ? "Complete Your Business Profile" : "Business Information"}
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {isRequired
                ? "Set up your business details to start managing products and orders."
                : "Update your business information anytime."}
            </p>
          </div>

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

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Section: Basic Info */}
            <fieldset className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 space-y-6">
              <legend className="text-lg font-semibold text-gray-800 dark:text-white/90 px-2">
                Basic Information
              </legend>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                  Business Address<span className="text-red-500 ml-0.5">*</span>
                </label>
                <textarea
                  name="business_address"
                  value={formData.business_address}
                  onChange={handleInputChange}
                  rows="3"
                  placeholder="e.g. 123 Main Street, Dhaka, Bangladesh"
                  className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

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
                  placeholder="e.g. 50"
                  className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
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
                  placeholder="e.g. 7"
                  className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                  Return/Refund Policy<span className="text-red-500 ml-0.5">*</span>
                </label>
                <textarea
                  name="return_policy"
                  value={formData.return_policy}
                  onChange={handleInputChange}
                  rows="3"
                  placeholder="e.g. 7-day return policy for unopened items in original packaging"
                  className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </fieldset>

            {/* Section: Payment Methods */}
            <fieldset className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 space-y-4">
              <legend className="text-lg font-semibold text-gray-800 dark:text-white/90 px-2">
                Accepted Payment Methods<span className="text-red-500 ml-0.5">*</span>
              </legend>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Add payment methods you accept (e.g., Bkash, Nagad, Rocket)
              </p>

              <div className="space-y-3">
                {formData.accepted_payment_methods.map((method, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                        {method.method}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {method.number}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePaymentMethod(index)}
                      className="ml-3 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                    Payment Method
                  </label>
                  <input
                    type="text"
                    value={paymentMethod.method}
                    onChange={(e) =>
                      setPaymentMethod({ ...paymentMethod, method: e.target.value })
                    }
                    placeholder="e.g. Bkash, Nagad, Rocket"
                    className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                    Account/Number
                  </label>
                  <input
                    type="text"
                    value={paymentMethod.number}
                    onChange={(e) =>
                      setPaymentMethod({ ...paymentMethod, number: e.target.value })
                    }
                    placeholder="e.g. 017123456789"
                    className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddPaymentMethod}
                  className="w-full h-10 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800/50"
                >
                  Add Payment Method
                </button>
              </div>
            </fieldset>

            {/* Section: COD */}
            <fieldset className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <legend className="text-lg font-semibold text-gray-800 dark:text-white/90 px-2">
                Payment Options
              </legend>
              <label className="flex items-center mt-4 cursor-pointer">
                <input
                  type="checkbox"
                  name="cod_enabled"
                  checked={formData.cod_enabled}
                  onChange={handleInputChange}
                  className="h-5 w-5 rounded border-gray-300 text-brand-600 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800"
                />
                <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-400">
                  Enable Cash on Delivery (COD)
                </span>
              </label>
            </fieldset>

            {/* Section: Area Overrides */}
            <fieldset className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 space-y-4">
              <legend className="text-lg font-semibold text-gray-800 dark:text-white/90 px-2">
                Area-Specific Delivery Charges (Optional)
              </legend>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Override default delivery charge for specific areas
              </p>

              <div className="space-y-3">
                {formData.delivery_area_overrides.map((override, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                        {override.area}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {override.charge} BDT
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAreaOverride(index)}
                      className="ml-3 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                    Area Name
                  </label>
                  <input
                    type="text"
                    value={areaOverride.area}
                    onChange={(e) =>
                      setAreaOverride({ ...areaOverride, area: e.target.value })
                    }
                    placeholder="e.g. Dhaka, Chittagong"
                    className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1.5">
                    Delivery Charge (BDT)
                  </label>
                  <input
                    type="number"
                    value={areaOverride.charge}
                    onChange={(e) =>
                      setAreaOverride({ ...areaOverride, charge: e.target.value })
                    }
                    step="0.01"
                    min="0"
                    placeholder="e.g. 75"
                    className="w-full h-11 rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddAreaOverride}
                  className="w-full h-10 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800/50"
                >
                  Add Area Override
                </button>
              </div>
            </fieldset>

            {/* Submit Button */}
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 h-12 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors"
              >
                {loading ? "Saving…" : "Save Business Profile"}
              </button>
              {!isRequired && (
                <button
                  type="button"
                  onClick={() => navigate("/page/dashboard", { replace: true })}
                  className="flex-1 h-12 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800/50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
