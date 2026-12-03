export default function EditProductModal({ d }) {
  const { editTarget, setEditTarget, editForm, setEditForm, saving, editError, handleEditSave } = d;
  return (
    <>
{/* Safe-edit Modal */}
{editTarget && (
  <div className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in">
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
      <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Edit Live Product</h3>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[280px] mt-0.5">
            {editTarget.product_name}
          </p>
        </div>
        <button
          onClick={() => setEditTarget(null)}
          disabled={saving}
          className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors disabled:opacity-40"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 space-y-1">
        <p className="font-extrabold flex items-center gap-1.5">
          <span>💡</span> Safe Field Updates
        </p>
        <p className="leading-relaxed opacity-90">
          Only price, discount, stock, and post link are editable directly. Changing title or description requires deleting and re-uploading to re-generate AI search embeddings.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Price (BDT)</label>
          <input autoComplete="off"
            type="number"
            min="0"
            step="0.01"
            value={editForm.price}
            onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
        </div>
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Discount Price (BDT)</label>
          <input autoComplete="off"
            type="number"
            min="0"
            step="0.01"
            value={editForm.discount_price}
            onChange={(e) => setEditForm({ ...editForm, discount_price: e.target.value })}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
        </div>
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Quantity (units) <span className="text-rose-500">*</span></label>
          <input autoComplete="off"
            type="number"
            min="0"
            step="1"
            required
            value={editForm.stock}
            onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
          {editTarget.pending_order_qty > 0 && editTarget.next_refill_qty != null && (
            <p className="text-[10px] mt-1 font-bold text-rose-600 dark:text-rose-400">
              Refill {editTarget.next_refill_qty} to fulfill the next pending order ({editTarget.pending_order_qty} unit(s) queued).
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Post Link (URL)</label>
          <input autoComplete="off"
            type="url"
            value={editForm.post_link}
            onChange={(e) => setEditForm({ ...editForm, post_link: e.target.value })}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
        </div>
      </div>

      {editError && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{editError}</p>}

      <div className="flex gap-3 pt-2">
        <button
          onClick={() => setEditTarget(null)}
          disabled={saving}
          className="flex-1 py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={handleEditSave}
          disabled={saving}
          className="flex-1 py-2.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold shadow-md shadow-brand-600/20 transition-all disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  </div>
)}
    </>
  );
}
