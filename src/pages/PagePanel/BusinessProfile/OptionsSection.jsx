export default function OptionsSection({ form }) {
  const { formData, handleInputChange } = form;
  return (
    <>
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

    </>
  );
}
