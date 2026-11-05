export default function DeliverySection({ form }) {
  const { formData, setFormData, areaOverride, setAreaOverride, handleInputChange, handleAddAreaOverride, handleRemoveAreaOverride } = form;
  return (
    <>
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
              className="w-full sm:flex-1 h-11 shrink-0 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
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

        {/* Backorder */}
        <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Backorder
              </label>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Accept orders when stock is 0. Excess goes on preorder.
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
                Preorder delivery — extra days added to normal delivery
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
                Customer sees: normal delivery days + this = preorder ETA.
              </p>
            </div>
          )}
        </div>

        {/* Remember returning customers */}
        <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Remember returning customers
              </label>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                When you approve an order, save the customer's name, phone and address so they don't retype them next time. Turn it off and nothing is saved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, remember_customers: !formData.remember_customers })}
              className="relative shrink-0"
              title={formData.remember_customers ? "Stop remembering customers" : "Remember customers"}
            >
              <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
                formData.remember_customers ? "bg-brand-500" : "bg-slate-200 dark:bg-slate-700"
              }`} />
              <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                formData.remember_customers ? "translate-x-7" : "translate-x-0"
              }`} />
            </button>
          </div>
        </div>
      </div>
    </div>

    </>
  );
}
