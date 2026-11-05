export default function ResetPasswordModal({ d }) {
  const { isResetModalOpen, setIsResetModalOpen, resetResult, setResetResult, resetSubmitting, page, handleResetPassword } = d;
  return (
    <>
{/* Reset Password Modal */}
{isResetModalOpen && (
  <div className="fixed inset-0 z-[100010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
    <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
      {!resetResult ? (
        <>
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-black text-slate-900 dark:text-white">Reset Password</h3>
            <button onClick={() => setIsResetModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold">✕</button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            A new password will be generated for <strong>{page.page_name || page.page_username}</strong>. All existing sessions will be invalidated. The password is shown once.
          </p>
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button onClick={() => setIsResetModalOpen(false)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all">Cancel</button>
            <button
              onClick={handleResetPassword}
              disabled={resetSubmitting}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-red-600/20 transition-all disabled:opacity-50"
            >
              {resetSubmitting ? "Generating..." : "Generate"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-black text-slate-900 dark:text-white">New Password</h3>
          </div>
          <div className="rounded-2xl bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-800 p-4">
            <p className="text-sm font-mono font-bold text-yellow-900 dark:text-yellow-200 break-all select-all">
              {resetResult.new_password}
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Share this with the page operator. It will not be shown again.</p>
          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => { setIsResetModalOpen(false); setResetResult(null); }}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
            >
              Done
            </button>
          </div>
        </>
      )}
    </div>
  </div>
)}
    </>
  );
}
