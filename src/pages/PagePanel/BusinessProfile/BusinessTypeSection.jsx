export default function BusinessTypeSection({ form }) {
  const { businessTypeOptions, formData, toggleBusinessType, handleInputChange } = form;
  return (
    <>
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
                  className={`group relative flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-4 py-3 rounded-2xl border text-[13px] sm:text-sm font-semibold transition-all duration-200 text-left ${
                    selected
                      ? "border-brand-500/80 bg-brand-500/10 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20 shadow-sm"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800/60"
                  }`}
                >
                  <span className="text-lg leading-none transition-transform group-hover:scale-110">{type.emoji}</span>
                  <span className="min-w-0 text-left leading-tight [overflow-wrap:anywhere]">{type.label_en}</span>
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
        <div className="mt-6">
          <label htmlFor="main_products" className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
            What do you mainly sell? <span className="normal-case font-medium text-slate-400">(optional)</span>
          </label>
          <input
            id="main_products"
            type="text"
            autoComplete="off"
            name="main_products"
            maxLength={300}
            value={formData.main_products}
            onChange={handleInputChange}
            placeholder="e.g., tea, rice and cooking oil, cleaning products"
            className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            In your own words. Helps the assistant understand what customers ask for.
          </p>
        </div>
      </div>
    </div>

    </>
  );
}
