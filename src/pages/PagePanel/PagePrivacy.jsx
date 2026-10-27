import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { pageMeAccount, deleteMyAccount, getMyDeleteRequest, requestMyDeletion, cancelMyDeletion } from "../../api";
import { logoutSession } from "../../utils/clearCache";

const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";
const input = "w-full h-11 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-4 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none";
const dateText = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");

// Page panel → Privacy & data: deleting the account is two steps. The owner sends a request, the admin
// approves it, and only then the delete form appears (so nobody deletes a whole Page by mistake).
// Disconnecting Facebook alone is on the Dashboard.
export default function PagePrivacy() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const account = useQuery({ queryKey: ["page-me-account"], queryFn: pageMeAccount });
  const request = useQuery({ queryKey: ["page-delete-request"], queryFn: getMyDeleteRequest });
  const pageName = account.data?.page_name || account.data?.page_username || "";
  const state = request.data?.status || "none";
  const [confirmName, setConfirmName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const ready = pageName && confirmName.trim().toLowerCase() === pageName.trim().toLowerCase() && password.length > 0;
  const refresh = () => qc.invalidateQueries({ queryKey: ["page-delete-request"] });

  async function act(fn, done) {
    setBusy(true); setError(null); setNotice(null);
    try {
      await fn();
      if (done) setNotice(done);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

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

  const cancelLink = (
    <button type="button" disabled={busy} onClick={() => act(cancelMyDeletion, "Deletion request cancelled.")}
      className="text-xs font-bold text-slate-600 underline disabled:opacity-50 dark:text-slate-300" data-testid="cancel-request">
      Cancel the request
    </button>
  );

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

        <SuccessAlert message={notice} />

        <section className={`${card} border-rose-200 p-4 sm:p-5 dark:border-rose-900/60`} data-testid="delete-account">
          <h2 className="text-sm font-black text-rose-600 dark:text-rose-400">Delete my account and all data</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Deleting removes your Page's account for good and cannot be undone: your products, orders, customers, business
            details, subscription and Facebook connection. A paid period that is still running is lost and not refunded.
            Messages in your Messenger inbox stay with Meta; we cannot delete them. To protect you from deleting by mistake,
            you first send a request, and we approve it.
          </p>

          {state === "pending" && (
            <div className="mt-4 space-y-2" data-testid="request-pending">
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
                Your request was sent on {dateText(request.data.requested_at)}. We review requests, usually within 2 business days.
                When it is approved, the delete button appears here.
              </p>
              {cancelLink}
            </div>
          )}

          {(state === "none" || state === "rejected") && (
            <div className="mt-4 space-y-3">
              {state === "rejected" && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300" data-testid="request-rejected">
                  Your last request was not approved{request.data.note ? `: ${request.data.note}` : "."} You can send a new one.
                </p>
              )}
              <ErrorAlert message={error} />
              <button
                type="button" disabled={busy || request.isLoading} data-testid="request-deletion-btn"
                onClick={() => act(requestMyDeletion, "Your request was sent. We will review it.")}
                className="h-11 w-full rounded-2xl bg-rose-600 px-5 text-sm font-extrabold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                {busy ? "Sending…" : "Request account deletion"}
              </button>
            </div>
          )}

          {state === "approved" && (
            <form onSubmit={remove} className="mt-4 space-y-3" data-testid="request-approved">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                Your request was approved. You can delete the account until {dateText(request.data.expires_at)}.
              </p>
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
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit" disabled={!ready || busy} data-testid="delete-account-btn"
                  className="h-11 w-full rounded-2xl bg-rose-600 px-5 text-sm font-extrabold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  {busy ? "Deleting…" : "Delete my account and all data"}
                </button>
                {cancelLink}
              </div>
            </form>
          )}
        </section>
      </div>
    </Layout>
  );
}
