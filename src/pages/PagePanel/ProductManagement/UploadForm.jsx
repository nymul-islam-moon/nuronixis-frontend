import { getProductValidationSummary } from "../../../utils/tokenCalculator";
import { msgClass } from "../../../lib/uiClasses";
import VariantsEditor from "../../../components/VariantsEditor";
import { AttributePairs } from "../../../components/VariantsEditor";

export default function UploadForm({ d }) {
  const { form, editingId, submitting, formMsg, validation, setValidation, attributes, hasVariants, setHasVariants, variantRows, setVariantRows, editingVariant, setEditingVariant, noPlan, listFull, listLimit, variantMode, variantErrors, handleFormChange, handleSubmitForm, handleCancelEdit } = d;
  return (
    <>
  {/* Upload form */}
  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
    <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">
      {editingId ? "Edit Product" : "Add Product"}
    </h2>

    {/* Slot cap / no-plan banner — shown above the form so it's obvious */}
    {!editingId && (noPlan || listFull) && (
      <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium border ${
        noPlan
          ? "bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400"
          : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400"
      }`}>
        {noPlan
          ? "No active plan — contact admin to assign a subscription before adding products."
          : `Your list holds ${listLimit} products, the most allowed while you fix names. Delete products you do not need, or give every variant of a product the exact same name.`}
      </div>
    )}

    {/* Validation errors */}
    {validation.errors.length > 0 && (
      <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 space-y-1">
        {validation.errors.map((err, i) => (
          <p key={i} className="text-xs font-semibold text-rose-700 dark:text-rose-400">• {err.error}</p>
        ))}
      </div>
    )}

    <form onSubmit={handleSubmitForm} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Product Name *</label>
          <input
            maxLength={200}
            className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
              form.product_name.length > 200 ? "border-rose-400 dark:border-rose-600" : "border-gray-200 dark:border-gray-700"
            }`}
            placeholder="e.g. Honey Pure 500g"
            value={form.product_name}
            onChange={e => handleFormChange("product_name", e.target.value)}
            disabled={submitting || !!editingVariant}
            autoComplete="off"
          />
          <p className={`text-right text-[10px] mt-0.5 ${form.product_name.length > 200 ? "text-rose-500" : "text-gray-400"}`}>
            {form.product_name.length}/200
          </p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Post Link *</label>
          <input
            maxLength={2048}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            placeholder="https://facebook.com/..."
            value={form.post_link}
            onChange={e => handleFormChange("post_link", e.target.value)}
            disabled={submitting}
            autoComplete="off"
          />
          <p className="text-right text-[10px] mt-0.5 text-gray-400">{form.post_link.length}/2048</p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Category</label>
          <input
            maxLength={100}
            className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
              form.category.length > 100 ? "border-rose-400 dark:border-rose-600" : "border-gray-200 dark:border-gray-700"
            }`}
            placeholder="e.g. Honey"
            value={form.category}
            onChange={e => handleFormChange("category", e.target.value)}
            disabled={submitting}
            autoComplete="off"
          />
          <p className={`text-right text-[10px] mt-0.5 ${form.category.length > 100 ? "text-rose-500" : "text-gray-400"}`}>
            {form.category.length}/100
          </p>
        </div>
        {!variantMode && (<>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Price (৳)</label>
          <input
            autoComplete="off"
            type="number" min="0" max="100000000" step="0.01"
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            placeholder="0.00"
            value={form.price}
            onChange={e => handleFormChange("price", e.target.value)}
            disabled={submitting}
          />
          <p className="text-[10px] mt-0.5 text-gray-400">Max ৳10,00,00,000</p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Discount Price (৳)</label>
          <input
            autoComplete="off"
            type="number" min="0" step="0.01"
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            placeholder="Optional — must be less than price"
            value={form.discount_price}
            onChange={e => handleFormChange("discount_price", e.target.value)}
            disabled={submitting}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Quantity *</label>
          <input
            autoComplete="off"
            type="number" min="0" max="1000000" step="1" required
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            placeholder="0"
            value={form.stock}
            onChange={e => handleFormChange("stock", e.target.value)}
            disabled={submitting}
          />
          <p className="text-[10px] mt-0.5 text-gray-400">Required. 0 = stock out (pre-order if backorder is on). Max 10,00,000.</p>
        </div>
        </>)}
      </div>
      <div>
        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Description</label>
        <textarea
          autoComplete="off"
          rows={3}
          maxLength={2500}
          className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none ${
            form.description.length > 2500 ? "border-rose-400 dark:border-rose-600" : "border-gray-200 dark:border-gray-700"
          }`}
          placeholder="Product description — max 2500 characters (~625 tokens)"
          value={form.description}
          onChange={e => handleFormChange("description", e.target.value)}
          disabled={submitting}
        />
        <p className={`text-right text-[10px] mt-0.5 ${form.description.length > 2500 ? "text-rose-500" : "text-gray-400"}`}>
          {form.description.length}/2500
        </p>
      </div>

      {!editingId && (
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
          <input type="checkbox" checked={hasVariants} disabled={submitting}
            onChange={(e) => { setHasVariants(e.target.checked); setValidation(getProductValidationSummary(e.target.checked ? { ...form, stock: "0", price: "", discount_price: "" } : form)); }}
            data-testid="has-variants" />
          This product has variants (size, colour, ...)
        </label>
      )}
      {variantMode && (
        <VariantsEditor attributes={attributes} rows={variantRows} onChange={setVariantRows}
          disabled={submitting} errors={variantErrors} />
      )}
      {editingVariant && (
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">This variant</label>
          <AttributePairs attributes={attributes} pairs={editingVariant.pairs} disabled={submitting}
            onChange={(pairs) => setEditingVariant({ pairs })} />
        </div>
      )}

      {/* Token budget indicator */}
      {validation.tokenData && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all ${
                !validation.tokenData.is_valid ? "bg-rose-500" :
                validation.tokenData.total_tokens > 800 ? "bg-amber-400" : "bg-emerald-500"
              }`}
              style={{ width: `${Math.min(100, (validation.tokenData.total_tokens / 1000) * 100)}%` }}
            />
          </div>
          <span className={`text-[10px] font-medium whitespace-nowrap ${
            !validation.tokenData.is_valid ? "text-rose-500" :
            validation.tokenData.total_tokens > 800 ? "text-amber-500" : "text-gray-400"
          }`}>
            {validation.tokenData.total_tokens}/1000 tokens
          </span>
        </div>
      )}

      {formMsg.text && (
        <p className={`text-sm font-medium ${msgClass(formMsg.type)}`}>{formMsg.text}</p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting || !validation.is_valid || variantErrors.length > 0 || (!editingId && (noPlan || listFull))}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
        >
          {submitting ? (editingId ? "Saving…" : "Adding…") : (editingId ? "Save Changes" : "Add Product")}
        </button>
        {editingId && (
          <button
            type="button"
            onClick={handleCancelEdit}
            className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  </div>
    </>
  );
}
