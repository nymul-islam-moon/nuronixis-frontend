import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert } from "../../components/Alert";
import { getMetaSelection, selectMetaPage } from "../../api";

/**
 * Shown after Facebook Login when the owner manages more than one Page:
 * they pick the one Nuronixis should answer.
 */
export default function MetaSelectPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sid = params.get("sid");
  const [pages, setPages] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (!sid) { setLoadError("This page selection has expired."); return; }
    getMetaSelection(sid)
      .then((list) => { setPages(list); if (list.length) setChosen(list[0].id); })
      .catch((err) => setLoadError(err.message));
  }, [sid]);

  const connect = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const result = await selectMetaPage(sid, chosen);
      if (result.status !== "connected") {
        navigate(`/page/dashboard?meta=error&reason=${encodeURIComponent(result.reason || "facebook_error")}`, { replace: true });
      } else if (result.warning) {
        navigate(`/page/dashboard?meta=error&reason=${encodeURIComponent(result.warning)}`, { replace: true });
      } else {
        navigate("/page/dashboard?meta=connected", { replace: true });
      }
    } catch (err) {
      setSaveError(err.message);
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Choose your Facebook Page</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            You manage more than one Page. Pick the one Nuronixis should answer messages for.
          </p>
        </div>

        {loadError ? (
          <div className="space-y-4">
            <ErrorAlert message={`${loadError} Please start the connection again from your dashboard.`} />
            <button
              onClick={() => navigate("/page/dashboard", { replace: true })}
              className="rounded-xl bg-brand-600 hover:bg-brand-500 px-4 py-2 text-xs font-extrabold text-white"
            >
              Back to dashboard
            </button>
          </div>
        ) : pages === null ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading your Pages…</p>
        ) : (
          <div className="space-y-3">
            {pages.map((p) => (
              <label
                key={p.id}
                className={`flex items-center gap-3 rounded-2xl border p-4 cursor-pointer transition-all ${chosen === p.id
                  ? "border-brand-500 bg-brand-50/60 dark:bg-brand-500/10"
                  : "border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] hover:border-gray-300"}`}
              >
                <input
                  type="radio"
                  name="fb-page"
                  value={p.id}
                  checked={chosen === p.id}
                  onChange={() => setChosen(p.id)}
                  className="h-4 w-4 accent-brand-600"
                />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-gray-800 dark:text-white/90">{p.name || p.id}</span>
                  {p.link && (
                    <a href={p.link} target="_blank" rel="noopener noreferrer"
                       className="block truncate text-xs text-brand-600 hover:underline dark:text-brand-400">
                      {p.link.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </span>
              </label>
            ))}
            <ErrorAlert message={saveError} />
            <div className="flex gap-3">
              <button
                onClick={connect}
                disabled={!chosen || saving}
                className="rounded-xl bg-[#1877F2] hover:bg-[#166FE5] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {saving ? "Connecting…" : "Connect this Page"}
              </button>
              <button
                onClick={() => navigate("/page/dashboard", { replace: true })}
                disabled={saving}
                className="rounded-xl border border-gray-300 dark:border-gray-700 px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
