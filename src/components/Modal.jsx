import { useEffect } from "react";
import { ErrorAlert } from "./Alert";

export function Modal({ isOpen, onClose, children, size = "sm" }) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
  };

  return (
    <div className="fixed inset-0 z-[100010] flex items-center justify-center">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className={`relative z-10 w-full ${sizeClasses[size]} mx-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-h-[90vh] overflow-y-auto`}>
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({ title, onClose }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h2>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export function ModalFooter({ children }) {
  return (
    <div className="flex gap-3 justify-end mt-6">
      {children}
    </div>
  );
}

const CONFIRM_TONES = {
  danger: {
    icon: "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-400",
    subtitle: "text-rose-600 dark:text-rose-400",
    button: "bg-rose-600 hover:bg-rose-500 shadow-rose-600/20",
  },
  warning: {
    icon: "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/50 text-amber-600 dark:text-amber-400",
    subtitle: "text-amber-600 dark:text-amber-400",
    button: "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20",
  },
};

const WARNING_ICON = (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
  </svg>
);

/**
 * In-app replacement for window.confirm(). Render it open while a target is
 * selected; keep it open while `loading` and show `error` inside it on failure.
 */
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  subtitle = "This action cannot be undone",
  message,
  confirmText = "Delete",
  loadingText = "Deleting…",
  tone = "danger",
  loading = false,
  error = null,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape" && !loading) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;
  const t = CONFIRM_TONES[tone] || CONFIRM_TONES.danger;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100010] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget && !loading) onClose(); }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          <div className={`shrink-0 w-12 h-12 rounded-2xl border flex items-center justify-center ${t.icon}`}>
            {WARNING_ICON}
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
            {subtitle && <p className={`text-xs font-semibold ${t.subtitle}`}>{subtitle}</p>}
          </div>
        </div>
        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{message}</div>
        <ErrorAlert message={error} />
        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 rounded-2xl active:scale-[0.98] text-xs font-extrabold text-white transition-all disabled:opacity-60 flex items-center justify-center gap-2 shadow-md ${t.button}`}
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                {loadingText}
              </>
            ) : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
