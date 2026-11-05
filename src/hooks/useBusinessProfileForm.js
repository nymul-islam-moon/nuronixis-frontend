import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getBusinessProfile, updateBusinessProfile, fetchBusinessTypes } from "../api";
import { DEFAULT_ADDRESS_FIELD_CONFIG, mergeAddressConfig } from "../lib/addressFields";

// State, loading and saving of the business profile form.
export function useBusinessProfileForm(isRequired) {
  const navigate = useNavigate();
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
    cod_enabled: false,
    accepted_payment_methods: [],
    delivery_area_overrides: [],
    backorder_enabled: false,
    remember_customers: true,
    backorder_extra_days: 7,
    business_types: [],
    address_field_config: DEFAULT_ADDRESS_FIELD_CONFIG,
    terms_accepted: false,
  });

  const [paymentMethod, setPaymentMethod] = useState({ method: "", number: "" });
  const [areaOverride, setAreaOverride] = useState({ area: "", charge: "" });
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [termsAlreadyAccepted, setTermsAlreadyAccepted] = useState(false);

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
          cod_enabled: !!d.cod_enabled,
          accepted_payment_methods: d.accepted_payment_methods || [],
          delivery_area_overrides: d.delivery_area_overrides || [],
          backorder_enabled: !!d.backorder_enabled,
          remember_customers: d.remember_customers !== false,
          backorder_extra_days: d.backorder_extra_days ?? 7,
          business_types: d.business_types || [],
          address_field_config: mergeAddressConfig(d.address_field_config),
          terms_accepted: !!d.terms_accepted,
        });
        setTermsAlreadyAccepted(!!d.terms_accepted);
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !formData.business_address ||
      !formData.delivery_charge_default ||
      !formData.max_delivery_days ||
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

    if (!termsAlreadyAccepted && !formData.terms_accepted) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }

    setLoading(true);
    try {
      await updateBusinessProfile({
        business_address: formData.business_address,
        contact_phone: formData.contact_phone || null,
        delivery_charge_default: parseFloat(formData.delivery_charge_default),
        max_delivery_days: parseInt(formData.max_delivery_days),
        cod_enabled: formData.cod_enabled,
        accepted_payment_methods: formData.accepted_payment_methods,
        delivery_area_overrides:
          formData.delivery_area_overrides.length > 0
            ? formData.delivery_area_overrides
            : undefined,
        backorder_enabled: !!formData.backorder_enabled,
        remember_customers: !!formData.remember_customers,
        backorder_extra_days:
          formData.backorder_extra_days === "" ? 0 : parseInt(formData.backorder_extra_days),
        business_types: formData.business_types,
        address_field_config: formData.address_field_config,
        terms_accepted: !!formData.terms_accepted,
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
  return {
    navigate, loading, error, setError, success, isLoadingProfile, businessTypeOptions,
    formData, setFormData, paymentMethod, setPaymentMethod, areaOverride, setAreaOverride, termsAlreadyAccepted,
    handleInputChange, toggleBusinessType, handleAddPaymentMethod, handleRemovePaymentMethod,
    handleAddAreaOverride, handleRemoveAreaOverride, toggleAddressField, handleSubmit, isRequired,
  };
}
