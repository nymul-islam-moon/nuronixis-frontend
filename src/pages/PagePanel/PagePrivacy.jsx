import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { pageMeAccount, deleteMyAccount } from "../../api";
import { logoutSession } from "../../utils/clearCache";

const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";
const input = "w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none";

// Page panel → Privacy & data: the owner deletes their account and everything stored for it.
// Disconnecting Facebook alone is on the Dashboard.
export default function PagePrivacy() {
  usePageAuthGuard();
  const account = useQuery({ queryKey: ["page-me-account"], queryFn: pageMeAccount });
  const pageName = account.data?.page_name || account.data?.page_username || "";
  const [confirmName, setConfirmName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const ready = pageName && confirmName.trim().toLowerCase() === pageName.trim().toLowerCase() && password.length > 0;

  async function remove(e) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true); setError(null);
    try {
      await deleteMyAccount({ password, confirmName });
      window.location.href = logoutSession();
    } catch (err) {
      setError(err.message);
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
            <Link to="/page/dashboard" className="underline">Dashboard</Link>. How we handle data is in the{" "}
            <Link to="/privacy-policy" className="underline">Privacy Policy</Link>.
          </p>
        </div>

        <section className={`${card} border-rose-200 p-4 sm:p-5 dark:border-rose-900/60`} data-testid="delete-account">
          <h2 className="text-sm font-black text-rose-600 dark:text-rose-400">Delete my account and all data</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            This deletes your Page's account right away and cannot be undone: your products, orders, customers, business
            details, subscription and Facebook connection. A paid period that is still running is lost and not refunded.
            Messages in your Messenger inbox stay with Meta; we cannot delete them.
          </p>
          <form onSubmit={remove} className="mt-4 space-y-3">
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
            <ErrorAlert message={error} />
            <button
              type="submit" disabled={!ready || busy} data-testid="delete-account-btn"
              className="h-11 w-full rounded-2xl bg-rose-600 px-5 text-sm font-extrabold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              {busy ? "Deleting…" : "Delete my account and all data"}
            </button>
          </form>
        </section>
      </div>
    </Layout>
  );
}
