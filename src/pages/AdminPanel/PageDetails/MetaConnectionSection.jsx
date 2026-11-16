import { MetaBadge } from "../PageDetailsParts";
import MetaDataList from "../../../components/MetaDataList";

export default function MetaConnectionSection({ d }) {
  const { setIsDisconnectOpen, disconnectError, setDisconnectError, page } = d;
  return (
    <>
      {/* Meta Connection */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between mb-5">
          <h2 className="text-base font-black text-slate-900 dark:text-white">Meta Connection</h2>
          <div className="flex gap-2">
            {page.is_meta_connected && (
              <button
                onClick={() => { setDisconnectError(""); setIsDisconnectOpen(true); }}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 text-xs font-bold rounded-xl transition-all"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
        {disconnectError && (
          <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400">{disconnectError}</p>
        )}

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-400">Status</span>
            <MetaBadge connected={page.is_meta_connected} />
          </div>
          {!page.is_meta_connected && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              The page owner connects their Facebook Page from their own dashboard (Connect Facebook Page).
            </p>
          )}
          {page.is_meta_connected && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Meta Page ID</span>
                <span className="font-mono text-xs text-slate-900 dark:text-white">{page.meta_page_id || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-600 dark:text-slate-400 shrink-0">Business</span>
                {page.meta_business ? (
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate" title={`Business ID ${page.meta_business.id}`}>
                      {page.meta_business.name || page.meta_business.id}
                    </span>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      page.meta_business.verification_status === "verified"
                        ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}>
                      {page.meta_business.verification_status === "verified" ? "Verified" : (page.meta_business.verification_status || "unknown").replace(/_/g, " ")}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">Not owned by a Business Portfolio</span>
                )}
              </div>
              {page.page_url && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-600 dark:text-slate-400 shrink-0">Page URL</span>
                  <a
                    href={page.page_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-brand-600 hover:text-brand-500 underline truncate"
                  >
                    {page.page_url.replace(/^https?:\/\//, "")}
                  </a>
                </div>
              )}
            </>
          )}
        </div>

        <MetaDataList d={d} />
      </div>
    </>
  );
}
