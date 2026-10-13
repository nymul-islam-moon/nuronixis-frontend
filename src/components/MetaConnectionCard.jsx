import { useState } from "react";
import PageAvatar from "./PageAvatar";
import { getMetaOAuthStartUrl, disconnectMyMeta } from "../api";
import { ConfirmModal } from "./Modal";
import { useConfirmAction } from "../hooks/useConfirmAction";

const BTN = "inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-extrabold transition-all disabled:opacity-60";

const FacebookIcon = () => (
  <svg className="w-5 h-5 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
  </svg>
);

/**
 * Page owner's Facebook Page connection: Connect / Reconnect / Disconnect.
 * `me` is the /api/page/me payload; `onChanged` refetches it.
 */
export default function MetaConnectionCard({ me, onChanged }) {
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null);

  const disconnect = useConfirmAction(async () => {
    await disconnectMyMeta();
    await onChanged?.();
  });

  const startConnect = async () => {
    setStarting(true);
    setStartError(null);
    try {
      window.location.href = await getMetaOAuthStartUrl();
    } catch (err) {
      setStartError(err.message);
      setStarting(false);
    }
  };

  if (me.is_meta_connected) {
    return (
      <>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 text-sm flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
            <PageAvatar name={me.page_name} url={me.profile_picture_url} className="w-10 h-10 rounded-full ring-2 ring-[#1877F2]/30" />
            <p className="text-xs">
              Connected to <strong className="text-slate-900 dark:text-white">{me.page_name || "your Facebook Page"}</strong> via Facebook
            </p>
          </div>
          <button
            onClick={() => disconnect.open()}
            className={`${BTN} bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400`}
          >
            Disconnect
          </button>
        </div>
        <ConfirmModal
          {...disconnect.modalProps}
          title="Disconnect Facebook Page?"
          subtitle="You can connect it again any time"
          confirmText="Disconnect"
          loadingText="Disconnecting…"
          message={`Nuronixis will stop answering messages on ${me.page_name || "your Page"} right away. Your products, orders and subscription are kept.`}
        />
      </>
    );
  }

  const broken = !!me.meta_disconnect_reason;
  return (
    <div className={`rounded-2xl border p-4 text-sm flex items-start gap-3.5 shadow-sm ${broken
      ? "border-amber-200 dark:border-amber-900/50 bg-amber-50/90 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
      : "border-blue-200 dark:border-blue-900/50 bg-blue-50/90 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300"}`}>
      <span className={broken ? "text-amber-500" : "text-[#1877F2]"}><FacebookIcon /></span>
      <div className="flex-1">
        <p className={`font-bold ${broken ? "text-amber-900 dark:text-amber-200" : "text-blue-900 dark:text-blue-200"}`}>
          {broken ? "Your Facebook connection stopped working" : "Connect your Facebook Page"}
        </p>
        <p className="mt-0.5 text-xs opacity-90">
          {broken
            ? me.meta_disconnect_reason
            : "You'll log in with Facebook and choose the Page Nuronixis should answer."}
        </p>
        {startError && <p className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">{startError}</p>}
        <button
          onClick={startConnect}
          disabled={starting}
          className={`${BTN} mt-3 bg-[#1877F2] hover:bg-[#166FE5] text-white shadow-sm`}
        >
          {starting ? "Opening Facebook…" : broken ? "Reconnect" : "Connect Facebook Page"}
        </button>
      </div>
    </div>
  );
}
