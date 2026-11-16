import { useNavigate } from "react-router-dom";

export default function ActionsSection({ form }) {
  const { formData, termsAlreadyAccepted, loading, isRequired } = form;
  const navigate = useNavigate();
  return (
    <>
    {/* Actions */}
    <div className="flex flex-col sm:flex-row gap-4 pt-2">
      <button
        type="submit"
        disabled={loading || (!termsAlreadyAccepted && !formData.terms_accepted)}
        className="flex-1 h-12 rounded-2xl bg-brand-500 hover:bg-brand-600 text-sm font-bold text-white shadow-lg shadow-brand-500/25 disabled:opacity-50 disabled:shadow-none transition-all duration-200 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            Saving Details…
          </>
        ) : (
          "Save Business Information"
        )}
      </button>
      {!isRequired && (
        <button
          type="button"
          onClick={() => navigate("/page/dashboard", { replace: true })}
          className="h-12 px-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all"
        >
          Cancel
        </button>
      )}
    </div>
    </>
  );
}
