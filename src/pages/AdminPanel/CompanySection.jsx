import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { saveSiteCompany } from "../../api";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useBranding, BRANDING_QUERY_KEY, DEFAULT_COMPANY } from "../../hooks/useBranding";

const FIELDS = [
  { key: "name", label: "Company name", hint: "Exactly as on the trade licence.", required: true },
  { key: "owner", label: "Proprietor", hint: "The owner's full name as on the trade licence. Shown on the website, which Meta checks." },
  { key: "website", label: "Website", hint: "e.g. https://nuronixis.com", type: "url" },
  { key: "address", label: "Address", hint: "Exactly as on the trade licence." },
  { key: "phone", label: "Phone", hint: "The number printed on the licence.", type: "tel" },
  { key: "email", label: "Email", hint: "A domain email (e.g. info@nuronixis.com).", type: "email" },
  { key: "support_url", label: "Support page", hint: "Where customers can reach you until an email is set.", type: "url" },
];

const pick = (company) => Object.fromEntries(FIELDS.map((f) => [f.key, company[f.key] ?? ""]));

// The company behind the product. Shown in the site footer, contact section, the
// built-in Privacy Policy / Terms and the Data Deletion page; change it here, no release needed.
export default function CompanySection() {
  const queryClient = useQueryClient();
  const { company } = useBranding();
  const [values, setValues] = useState(() => pick(company));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!dirty) setValues(pick(company));
  }, [company, dirty]); // company is memoised in useBranding

  const onChange = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setDirty(true);
  };

  const onSave = async (e) => {
    e.preventDefault();
    setError(null); setNotice(null); setSaving(true);
    try {
      await saveSiteCompany(values);
      await queryClient.invalidateQueries({ queryKey: BRANDING_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["legal_page"] });
      setDirty(false);
      setNotice("Company details saved. They now show across the website and in the built-in legal pages.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSave} className="space-y-4" data-testid="company-form">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        This is the business behind {DEFAULT_COMPANY.product_name}, shown on the website and in the Privacy Policy and Terms. Leave a field empty to hide it. Keep these identical to your trade
        licence and website, because Meta compares them during business verification.
      </p>
      <SuccessAlert message={notice} />
      <ErrorAlert message={error} />
      <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5">
        {FIELDS.map((f) => (
          <label key={f.key} className={`block ${f.key === "address" ? "sm:col-span-2" : ""}`}>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{f.label}</span>
            <input
              data-testid={`company-input-${f.key}`}
              type={f.type || "text"}
              value={values[f.key]}
              onChange={onChange(f.key)}
              required={f.required}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">{f.hint}</span>
          </label>
        ))}
      </div>
      <button
        type="submit"
        disabled={saving || !dirty}
        className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl shadow-sm shadow-brand-600/20 transition-all disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save company details"}
      </button>
    </form>
  );
}
