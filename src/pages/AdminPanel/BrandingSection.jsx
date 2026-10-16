import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { uploadSiteLogo, deleteSiteLogo } from "../../api";
import BrandLogo from "../../components/BrandLogo";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useBranding, BRANDING_QUERY_KEY } from "../../hooks/useBranding";

const LOGO_TYPES = "image/png,image/jpeg,image/webp";

// Website logo shown in the header, sidebar, login screens, home and legal
// pages, and as the browser tab icon. Stored on the server under
// media/site/branding/ (re-encoded as PNG, max 1024 px).
export default function BrandingSection() {
  const queryClient = useQueryClient();
  const { logoUrl } = useBranding();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: BRANDING_QUERY_KEY });

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null); setNotice(null); setBusy(true);
    try {
      await uploadSiteLogo(file);
      await refresh();
      setNotice("Logo updated. It now shows across the website and admin panel.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async () => {
    setError(null); setNotice(null); setBusy(true);
    try {
      await deleteSiteLogo();
      await refresh();
      setConfirmRemove(false);
      setNotice("Logo removed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <span>🎨</span> Branding
        </h3>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          The logo used across the website, the admin and page-owner panels, and the browser tab.
        </p>
      </div>

      <SuccessAlert message={notice} />
      <ErrorAlert message={error} />

      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="flex items-end gap-4">
          <BrandLogo className="w-24 h-24 rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700" />
          <BrandLogo className="w-12 h-12 rounded-full ring-1 ring-slate-200 dark:ring-slate-700" />
          <BrandLogo className="w-8 h-8 rounded-full ring-1 ring-slate-200 dark:ring-slate-700" />
        </div>
        <div className="flex-1 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {logoUrl ? "Current logo, shown at the sizes used in the app." : "No logo uploaded yet — the letter mark is shown instead."}
            <br />
            Square image, <strong>1024 × 1024 PNG</strong> recommended (PNG, JPG or WebP, at least 128 px, up to 5 MB).
            Keep the mark centred with some padding — small sizes are shown in a circle.
          </p>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept={LOGO_TYPES} className="hidden" onChange={onPick} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl shadow-sm shadow-brand-600/20 transition-all disabled:opacity-50"
            >
              {busy ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
            </button>
            {logoUrl && (
              <button
                type="button"
                onClick={() => { setError(null); setConfirmRemove(true); }}
                disabled={busy}
                className="px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 text-xs font-bold rounded-xl transition-all disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmRemove}
        onClose={() => { if (!busy) setConfirmRemove(false); }}
        onConfirm={onRemove}
        loading={busy}
        title="Remove the logo?"
        subtitle="You can upload a new one any time"
        confirmText="Remove"
        loadingText="Removing…"
        message="The website, panels and browser tab will show the letter mark until a new logo is uploaded."
      />
    </div>
  );
}
