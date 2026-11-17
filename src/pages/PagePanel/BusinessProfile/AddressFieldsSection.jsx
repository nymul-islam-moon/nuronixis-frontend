import { ADDRESS_FIELDS } from "../../../lib/addressFields";


export default function AddressFieldsSection({ form }) {
  const { formData, toggleAddressField } = form;
  return (
    <>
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

    </>
  );
}
