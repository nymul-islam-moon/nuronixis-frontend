export default function PaymentSection({ form }) {
  const { formData, paymentMethod, setPaymentMethod, handleAddPaymentMethod, handleRemovePaymentMethod } = form;
  return (
    <>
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

    </>
  );
}
