export default function DeletePermissionSection({ d }) {
  const { deletePermToggling, page, handleToggleDeletePerm } = d;
  return (
    <>
      {/* Product Delete Button */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Product Delete Button</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {page.delete_button_enabled
                ? "Enabled — the page owner sees a Delete button on each product row (hard delete, irreversible)."
                : "Disabled — the Delete button is hidden from the page owner's products list."}
            </p>
          </div>
          <button
            onClick={handleToggleDeletePerm}
            disabled={deletePermToggling}
            className="relative shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            title={page.delete_button_enabled ? "Disable delete" : "Enable delete"}
          >
            <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
              page.delete_button_enabled ? "bg-rose-500" : "bg-slate-200 dark:bg-slate-700"
            }`} />
            <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
              page.delete_button_enabled ? "translate-x-7" : "translate-x-0"
            }`} />
          </button>
        </div>
      </div>
    </>
  );
}
