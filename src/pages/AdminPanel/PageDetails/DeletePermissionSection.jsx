import Toggle from "../../../components/Toggle";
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
          <Toggle checked={!!page.delete_button_enabled} tone="danger" onChange={handleToggleDeletePerm} disabled={deletePermToggling}
            label="Delete button for the page owner" title={page.delete_button_enabled ? "Disable delete" : "Enable delete"} />
        </div>
      </div>
    </>
  );
}
