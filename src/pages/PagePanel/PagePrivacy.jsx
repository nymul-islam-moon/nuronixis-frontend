import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { pageMeAccount, deleteMyAccount, getMyDeleteRequest, cancelMyDeletion } from "../../api";
import { logoutSession } from "../../utils/clearCache";
import { card } from "../../lib/uiClasses";

const input = "w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none";
const dateText = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

// Page panel → Privacy & data. The owner asks to delete the Page; it and all its data are removed within 24 hours.
// Until then the owner can cancel. Disconnecting Facebook is on the Dashboard.
export default function PagePrivacy() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const account = useQuery({ queryKey: ["page-me-account"], queryFn: pageMeAccount });
  const request = useQuery({ queryKey: ["page-delete-request"], queryFn: getMyDeleteRequest });
  const pageName = account.data?.page_name || account.data?.page_username || "";
  const scheduled = request.data?.status === "scheduled";
  const [confirmName, setConfirmName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const ready = pageName && confirmName.trim().toLowerCase() === pageName.trim().toLowerCase() && password.length > 0;
  const refresh = () => qc.invalidateQueries({ queryKey: ["page-delete-request"] });

  async function schedule(e) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      await deleteMyAccount({ password, confirmName });
      setPassword(""); setConfirmName("");
      setNotice("Your Page will be deleted within 24 hours. You can cancel until then.");
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true); setError(null); setNotice(null);
    try {
      await cancelMyDeletion();
      setNotice("Deletion cancelled. Your Page stays.");
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Privacy &amp; data</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            You control your data. To only stop the assistant from using your Facebook Page, use Disconnect on the{" "}
            <Link to="/shop" className="underline">Dashboard</Link>. How we handle data is in the{" "}
            <Link to="/privacy-policy" className="underline">Privacy Policy</Link>.
          </p>
        </div>

        <SuccessAlert message={notice} />
        <ErrorAlert message={error} />

        <section className={`${card} border-rose-200 p-4 sm:p-5 dark:border-rose-900/60`} data-testid="delete-account">
          <h2 className="text-sm font-black text-rose-600 dark:text-rose-400">Delete my Page and all its data</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Your Page and everything stored for it is removed within 24 hours: products, orders, customers, messages,
            business details and subscription records. This cannot be undone once it is done.
          </p>

          {scheduled && (
            <div className="mt-4 space-y-3" data-testid="request-scheduled">
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
                Your Page will be deleted on {dateText(request.data.delete_at)}.
              </p>
              <button type="button" disabled={busy} onClick={cancel} data-testid="cancel-request"
                className="h-11 w-full rounded-2xl border border-slate-300 px-5 text-sm font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-40 sm:w-auto dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                Cancel the deletion
              </button>
            </div>
          )}

          {!scheduled && (
            <form onSubmit={schedule} className="mt-4 space-y-3" data-testid="request-form">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Type your Page name to confirm: <span className="font-black">{pageName || "…"}</span>
                </label>
                <input autoComplete="off" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} className={input} data-testid="confirm-name" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Your password</label>
                <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} data-testid="confirm-password" />
              </div>
              <button type="submit" disabled={!ready || busy} data-testid="delete-account-btn"
                className="h-11 w-full rounded-2xl bg-rose-600 px-5 text-sm font-extrabold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
                {busy ? "Sending…" : "Delete my Page"}
              </button>
            </form>
          )}
        </section>
      </div>
    </Layout>
  );
}
