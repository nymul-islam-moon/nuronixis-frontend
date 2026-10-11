import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import TopupModal from "../../components/TopupModal";
import { ConfirmModal } from "../../components/Modal";
import {
  fetchPage, connectPageMeta, disconnectPageMeta, adminResetPagePassword, fetchWebhookHealth,
  toggleConversationLog, toggleLlm, setDeletePermission, fetchPageCostSummary,
  fetchPageSubscriptionHistory, fetchServerConfig,
} from "../../api";
import SubscriptionHistory from "../../components/SubscriptionHistory";
import { ErrorAlert } from "../../components/Alert";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtBdt(v) {
  return v == null ? "—" : `${Number(v).toLocaleString("en-BD", { minimumFractionDigits: 2 })} BDT`;
}

function fmtN(v) {
  return (v ?? 0).toLocaleString("en-BD");
}

function fmtTs(unix) {
  if (!unix) return "—";
  return new Date(unix * 1000).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function MetaBadge({ connected }) {
  return connected ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
      Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
      Pending
    </span>
  );
}

function SubStatePill({ state }) {
  const styles = {
    active: "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300",
    grace: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300",
    halted: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${styles[state] || "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"}`}>
      {state ?? "None"}
    </span>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value ?? "—"}</p>
    </div>
  );
}

export default function PageDetails() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Meta modal
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [disconnectError, setDisconnectError] = useState("");
  const [metaSubmitting, setMetaSubmitting] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [metaFormData, setMetaFormData] = useState({
    meta_page_access_token: "",
    meta_app_id: "",
    meta_app_secret: "",
    meta_webhook_verify_token: "",
  });

  // Meta status check
  const [metaStatus, setMetaStatus] = useState(null);
  const [metaStatusLoading, setMetaStatusLoading] = useState(false);
  const [metaStatusError, setMetaStatusError] = useState("");

  // Reset password modal
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetResult, setResetResult] = useState(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);

  // Assign subscription modal
  const [isAssignSubOpen, setIsAssignSubOpen] = useState(false);
  const [isTopupOpen, setIsTopupOpen] = useState(false);

  // Conversation log toggle
  const [convLogToggling, setConvLogToggling] = useState(false);
  const [llmToggling, setLlmToggling] = useState(false);

  // Delete-button permission toggle
  const [deletePermToggling, setDeletePermToggling] = useState(false);
  const [actionError, setActionError] = useState(null);

  const { data: pageData, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin_page", pageId],
    queryFn: () => fetchPage(pageId),
    // Keeps the worker panel's "currently working" count reasonably live
    // without a dedicated poll — same cadence as the Settings dashboard.
    refetchInterval: 15_000,
  });

  const { data: costSummary } = useQuery({
    queryKey: ["page-cost-summary", pageId],
    queryFn: () => fetchPageCostSummary(pageId),
    enabled: !!pageId,
  });

  // Phase 4 — lifetime subscription purchase history (every plan this page
  // has ever bought, not just the current period) + real per-message cost
  // for the "what they bought vs what it actually cost" summary.
  const { data: subHistory, isLoading: historyLoading, isError: historyError } = useQuery({
    queryKey: ["page-subscription-history", pageId],
    queryFn: () => fetchPageSubscriptionHistory(pageId),
    enabled: !!pageId,
  });

  const { data: serverConfig } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
    staleTime: 60_000,
  });

  const page = pageData || {};

  const sub = page.subscription ?? {};
  const subscriptionState = sub.state ?? null;
  const serverPaidUntil = sub.server_paid_until ?? null;
  const serverDaysLeft = sub.server_days_left ?? null;
  const productSlotsUsed = sub.product_slots_used ?? 0;
  const productSlotsPurchased = sub.product_slots_purchased ?? 0;
  const messagesRemaining = sub.messages_remaining ?? null;
  const bundle = sub.bundle_pack ?? null;

  // Phase 4 — worst-case messages cost so far this period, from the real
  // bounded-pipeline rate (server_capacity_service/message_cost_service),
  // not a live reconciliation. Ceiling, not an average.
  const messagesUsed = bundle?.messages_total != null && messagesRemaining !== null
    ? Math.max(0, bundle.messages_total - messagesRemaining)
    : null;
  const costPerMessage = serverConfig?.cost_per_message_bdt ?? 0;
  const messagesCostBdt = messagesUsed !== null ? messagesUsed * costPerMessage : null;

  const productsCount = page.catalog?.products_count ?? 0;

  const canEnableLLM = page.is_meta_connected && subscriptionState === "active";

  const openMetaModal = () => {
    setMetaFormData({ meta_page_access_token: "", meta_app_id: "", meta_app_secret: "", meta_webhook_verify_token: "" });
    setMetaError("");
    setIsMetaModalOpen(true);
  };

  const handleConnectMeta = async () => {
    if (!metaFormData.meta_page_access_token || !metaFormData.meta_app_id || !metaFormData.meta_app_secret || !metaFormData.meta_webhook_verify_token) {
      setMetaError("All four fields are required.");
      return;
    }
    setMetaSubmitting(true);
    setMetaError("");
    try {
      await connectPageMeta(pageId, metaFormData);
      setIsMetaModalOpen(false);
      setMetaStatus(null);
      refetch();
    } catch (err) {
      setMetaError(err.message || "Failed to connect Meta. Check credentials and try again.");
    } finally {
      setMetaSubmitting(false);
    }
  };

  const handleDisconnectMeta = async () => {
    setDisconnecting(true);
    setDisconnectError("");
    try {
      await disconnectPageMeta(pageId);
      setIsDisconnectOpen(false);
      setMetaStatus(null);
      refetch();
    } catch (err) {
      setIsDisconnectOpen(false);
      setDisconnectError(err.message || "Failed to disconnect Meta.");
    } finally {
      setDisconnecting(false);
    }
  };

  const handleCheckStatus = async () => {
    setMetaStatusLoading(true);
    setMetaStatusError("");
    setMetaStatus(null);
    try {
      const result = await fetchWebhookHealth(pageId);
      setMetaStatus(result);
    } catch (err) {
      setMetaStatusError(err.message || "Failed to check status.");
    } finally {
      setMetaStatusLoading(false);
    }
  };

  const handleToggleDeletePerm = async () => {
    setActionError(null);
    setDeletePermToggling(true);
    try {
      await setDeletePermission(pageId, !page.delete_button_enabled);
      refetch();
    } catch (err) {
      setActionError("Failed to toggle delete permission: " + (err.message || "Unknown error"));
    } finally {
      setDeletePermToggling(false);
    }
  };

  const handleToggleConvLog = async () => {
    setActionError(null);
    setConvLogToggling(true);
    try {
      await toggleConversationLog(pageId);
      refetch();
    } catch (err) {
      setActionError("Failed to toggle conversation logging: " + (err.message || "Unknown error"));
    } finally {
      setConvLogToggling(false);
    }
  };

  const handleToggleLlm = async () => {
    setActionError(null);
    setLlmToggling(true);
    try {
      await toggleLlm(pageId);
      refetch();
    } catch (err) {
      setActionError(`Failed to toggle ${APP_NAME}: ` + (err.message || "Unknown error"));
    } finally {
      setLlmToggling(false);
    }
  };

  const handleResetPassword = async () => {
    setActionError(null);
    setResetSubmitting(true);
    try {
      const result = await adminResetPagePassword(pageId);
      setResetResult(result);
    } catch (err) {
      setActionError("Failed to reset password: " + (err.message || "Unknown error"));
      setIsResetModalOpen(false);
    } finally {
      setResetSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl pb-12">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
          <div>
            <button
              onClick={() => navigate("/admin/pages")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all mb-3"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Pages
            </button>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {isLoading ? "Loading..." : page.page_name || "Unnamed Page"}
            </h1>
            {page.page_username && (
              <p className="mt-1 text-sm font-mono text-slate-500 dark:text-slate-400">{page.page_username}</p>
            )}
          </div>

          {!isLoading && !isError && (
            <div className="flex flex-col gap-2 shrink-0 items-end">
              <button
                onClick={() => navigate(`/admin/pages/${pageId}/conversations`)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-2xl shadow-sm shadow-brand-600/20 transition-all"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                Conversations
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsAssignSubOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-all"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Assign Subscription
                </button>
                <button
                  onClick={() => setIsTopupOpen(true)}
                  disabled={!bundle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 text-xs font-bold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  title={!bundle ? "Assign a subscription first" : "Add messages or product slots to the current plan"}
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Top Up
                </button>
                <button
                  onClick={() => { setResetResult(null); setIsResetModalOpen(true); }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 text-xs font-bold rounded-xl transition-all"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  Reset Password
                </button>
              </div>
            </div>
          )}
        </div>

        <ErrorAlert message={actionError} className="mb-6" />

        {isError ? (
          <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-12 flex flex-col items-center gap-4 text-center">
            <svg className="w-12 h-12 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-slate-500 dark:text-slate-400 text-sm">This page could not be found or no longer exists.</p>
            <button
              onClick={() => navigate("/admin/dashboard")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7m-9 5v6h4v-6m5 0H5" />
              </svg>
              Go to Dashboard
            </button>
          </div>
        ) : isLoading ? (
          <div className="text-center py-12 text-sm text-slate-500 dark:text-slate-400">Loading page details...</div>
        ) : (
          <div className="space-y-8">

            {/* Quick stats */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <StatBox label="Products" value={productsCount} />
              <StatBox
                label="Days Left"
                value={serverDaysLeft !== null ? `${serverDaysLeft}d` : "—"}
              />
              <StatBox label="Member Since" value={fmtDate(page.created_at)} />
            </div>

            {/* Meta Connection */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-black text-slate-900 dark:text-white">Meta Connection</h2>
                <div className="flex gap-2">
                  {page.is_meta_connected && (
                    <button
                      onClick={handleCheckStatus}
                      disabled={metaStatusLoading}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-all disabled:opacity-50"
                    >
                      {metaStatusLoading ? "Checking..." : "Check Status"}
                    </button>
                  )}
                  <button
                    onClick={openMetaModal}
                    className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl shadow-sm shadow-brand-600/20 transition-all"
                  >
                    {page.is_meta_connected ? "Update Credentials" : "Connect"}
                  </button>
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
                {page.is_meta_connected && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Meta Page ID</span>
                      <span className="font-mono text-xs text-slate-900 dark:text-white">{page.meta_page_id || "—"}</span>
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

              {/* Status check result */}
              {metaStatusError && (
                <div className="mt-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-800 p-3 text-xs text-red-700 dark:text-red-400">
                  {metaStatusError}
                </div>
              )}

              {metaStatus && (() => {
                const st = metaStatus.status;
                const isHealthy = st === "healthy";
                const isError = st === "error" || st === "token_invalid";
                const cardCls = isHealthy
                  ? "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-800"
                  : isError
                  ? "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-800"
                  : "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-800";
                const pillCls = isHealthy
                  ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                  : isError
                  ? "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300";
                const tokenInfo = metaStatus.token_info;
                return (
                  <div className={`mt-4 rounded-xl p-4 border text-xs space-y-2 ${cardCls}`}>
                    <p className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      Connection Status
                      <span className={`px-2 py-0.5 rounded-full font-bold ${pillCls}`}>{st}</span>
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">{metaStatus.message}</p>
                    {tokenInfo && (
                      <>
                        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 pt-1 border-t border-black/5 dark:border-white/5">
                          <span>Token Type</span>
                          <span className="font-mono">{tokenInfo.type}</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                          <span>Lifetime</span>
                          <span className={`font-bold ${tokenInfo.is_permanent ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}>
                            {tokenInfo.is_permanent ? "Permanent (never expires)" : `Expires ${fmtTs(tokenInfo.expires_at)}`}
                          </span>
                        </div>
                        {tokenInfo.scopes?.length > 0 && (
                          <div className="text-slate-500 dark:text-slate-500">
                            Scopes: {tokenInfo.scopes.join(", ")}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Subscription */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <h2 className="text-base font-black text-slate-900 dark:text-white mb-5">Subscription</h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">State</span>
                  <SubStatePill state={subscriptionState} />
                </div>

                {bundle && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Bundle Pack</span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{bundle.name}</span>
                  </div>
                )}

                {serverPaidUntil && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Paid Until</span>
                    <span className="text-xs font-mono text-slate-900 dark:text-white">{fmtDate(serverPaidUntil)}</span>
                  </div>
                )}

                {serverDaysLeft !== null && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Days Remaining</span>
                    <span className={`text-sm font-extrabold ${serverDaysLeft <= 5 ? "text-red-600 dark:text-red-400" : serverDaysLeft <= 14 ? "text-amber-600 dark:text-amber-400" : "text-green-600 dark:text-green-400"}`}>
                      {serverDaysLeft} days
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Products Used</p>
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      {productSlotsUsed}
                      {productSlotsPurchased > 0 && (
                        <span className="text-sm font-semibold text-slate-400 dark:text-slate-500"> / {productSlotsPurchased}</span>
                      )}
                    </p>
                    {productSlotsPurchased > 0 && (
                      <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand-500 transition-all"
                          style={{ width: `${Math.min(100, (productSlotsUsed / productSlotsPurchased) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Messages Left</p>
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      {messagesRemaining !== null ? messagesRemaining.toLocaleString() : "—"}
                    </p>
                    {bundle?.messages_total > 0 && messagesRemaining !== null && (
                      <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all"
                          style={{ width: `${Math.min(100, (messagesRemaining / bundle.messages_total) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* LLM status — manual on/off. Enabling needs Meta connected +
                    active subscription (enforced server-side); disabling is
                    always allowed and takes effect on the next message.
                    Badge reflects whether the bot will ACTUALLY reply
                    (llm_enabled AND eligible) — the switch reflects the
                    admin's manual setting on its own, so a page that's
                    manually on but currently ineligible (e.g. subscription
                    lapsed) shows the switch on but the badge "Inactive". */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{APP_NAME}</span>
                    <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      canEnableLLM && page.llm_enabled
                        ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                    }`}>
                      {canEnableLLM && page.llm_enabled ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <button
                    onClick={handleToggleLlm}
                    disabled={llmToggling || (!canEnableLLM && !page.llm_enabled)}
                    className="relative shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                    title={
                      !canEnableLLM && !page.llm_enabled
                        ? "Meta must be connected and subscription active to enable"
                        : page.llm_enabled ? `Turn off ${APP_NAME} for this page` : `Turn on ${APP_NAME} for this page`
                    }
                  >
                    <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
                      page.llm_enabled ? "bg-brand-500" : "bg-slate-200 dark:bg-slate-700"
                    }`} />
                    <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                      page.llm_enabled ? "translate-x-7" : "translate-x-0"
                    }`} />
                  </button>
                </div>

                {!canEnableLLM && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-800 p-3">
                    <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 mb-2">{APP_NAME} requirements not met</p>
                    <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
                      <li className={`flex items-center gap-1.5 ${page.is_meta_connected ? "opacity-40 line-through" : ""}`}>
                        {page.is_meta_connected ? "✓" : "✗"} Meta must be connected
                      </li>
                      <li className={`flex items-center gap-1.5 ${subscriptionState === "active" ? "opacity-40 line-through" : ""}`}>
                        {subscriptionState === "active" ? "✓" : "✗"} Subscription must be active
                      </li>
                    </ul>
                  </div>
                )}

                {/* Product enrichment cost — this subscription period */}
                {costSummary && costSummary.subscription_period_id && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                      Product Cost (this subscription period)
                    </p>
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        <tr>
                          <td className="py-1.5 text-slate-600 dark:text-slate-400">Total ({costSummary.product_count} product{costSummary.product_count === 1 ? "" : "s"})</td>
                          <td className="py-1.5 text-right font-bold text-slate-900 dark:text-white">{fmtBdt(costSummary.total_cost_bdt)}</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-slate-600 dark:text-slate-400">Highest cost row</td>
                          <td className="py-1.5 text-right font-bold text-red-600 dark:text-red-400">
                            {fmtBdt(costSummary.max_cost_bdt)}
                            {costSummary.max_product_name && (
                              <span className="block font-normal text-slate-400 dark:text-slate-500">{costSummary.max_product_name}</span>
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-slate-600 dark:text-slate-400">Lowest cost row</td>
                          <td className="py-1.5 text-right font-bold text-green-600 dark:text-green-400">
                            {fmtBdt(costSummary.min_cost_bdt)}
                            {costSummary.min_product_name && (
                              <span className="block font-normal text-slate-400 dark:text-slate-500">{costSummary.min_product_name}</span>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Message cost — worst-case ceiling, not a live measurement.
                    See message_cost_service.py: bounded by the input length
                    cap + each call site's output cap, so this is a real
                    number, never a hidden/unknowable one. */}
                {messagesUsed !== null && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                      Message Cost (this subscription period, worst case)
                    </p>
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        <tr>
                          <td className="py-1.5 text-slate-600 dark:text-slate-400">
                            {fmtN(messagesUsed)} message{messagesUsed === 1 ? "" : "s"} used × {fmtBdt(costPerMessage)}
                          </td>
                          <td className="py-1.5 text-right font-bold text-slate-900 dark:text-white">
                            {fmtBdt(messagesCostBdt)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                      Ceiling cost, not a live measurement — bounded by the message-length cap and each
                      LLM call's output limit, so actual spend per message is always at or below this.
                    </p>
                  </div>
                )}

                {/* What they paid vs what it actually cost — profit at a glance */}
                {bundle?.price_bdt != null && (costSummary || messagesCostBdt !== null) && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    {(() => {
                      const paid = bundle.price_bdt;
                      const cost = (costSummary?.total_cost_bdt ?? 0) + (messagesCostBdt ?? 0);
                      const profit = paid - cost;
                      return (
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                            Paid {fmtBdt(paid)} — cost so far {fmtBdt(cost)}
                          </span>
                          <span className={`text-sm font-black ${profit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                            {profit >= 0 ? "+" : ""}{fmtBdt(profit)}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>

            {/* Worker Allocation — live per-page panel. "Allocated" is the
                plan's fair-share weight (a ceiling under contention, not a
                fixed reservation — idle pages' workers flow to busy pages
                automatically). "Currently working" is a real, live count. */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <h2 className="text-base font-black text-slate-900 dark:text-white mb-1">
                Worker Allocation
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Allocated is this plan's fair-share weight, not a fixed reservation — when this
                page is idle, its workers are used by other pages, and it can briefly use more
                than its weight when the room has spare capacity.
              </p>
              {!page.worker_panel?.room_configured ? (
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-4 py-3">
                  ⚠️ No worker room configured — set SERVER_CORES in .env and restart.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                      Allocated
                    </p>
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      {page.worker_panel?.allocated ?? "—"}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                      Currently Working
                    </p>
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      {page.worker_panel?.currently_working ?? 0}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Lifetime Subscription Purchase History — every plan this
                page has ever bought, not just the current period. */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <h2 className="text-base font-black text-slate-900 dark:text-white mb-5">
                Subscription Purchase History
              </h2>
              <SubscriptionHistory
                data={subHistory}
                isLoading={historyLoading}
                isError={historyError}
                emptyLabel="This page hasn't bought a subscription yet."
              />
            </div>

            {/* Conversation Logging */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">Conversation Logging</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {page.conversation_log_enabled
                      ? "Active — all inbound and outbound messages are being recorded."
                      : "Inactive — enable to start recording customer conversations."}
                  </p>
                </div>
                <button
                  onClick={handleToggleConvLog}
                  disabled={convLogToggling}
                  className="relative shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  title={page.conversation_log_enabled ? "Disable logging" : "Enable logging"}
                >
                  <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
                    page.conversation_log_enabled ? "bg-brand-500" : "bg-slate-200 dark:bg-slate-700"
                  }`} />
                  <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                    page.conversation_log_enabled ? "translate-x-7" : "translate-x-0"
                  }`} />
                </button>
              </div>
            </div>

            {/* Product Delete Button */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">Product Delete Button</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {page.delete_button_enabled
                      ? "Enabled — the page owner sees a Delete button on each product row (hard delete, irreversible)."
                      : "Disabled — the Delete button is hidden from the page owner's products list."}
                  </p>
                </div>
                <button
                  onClick={handleToggleDeletePerm}
                  disabled={deletePermToggling}
                  className="relative shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  title={page.delete_button_enabled ? "Disable delete" : "Enable delete"}
                >
                  <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
                    page.delete_button_enabled ? "bg-rose-500" : "bg-slate-200 dark:bg-slate-700"
                  }`} />
                  <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                    page.delete_button_enabled ? "translate-x-7" : "translate-x-0"
                  }`} />
                </button>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Connect / Update Meta Modal */}
      {isMetaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {page.is_meta_connected ? "Update Meta Credentials" : "Connect Meta"}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{page.page_name || page.page_username}</p>
              </div>
              <button
                onClick={() => setIsMetaModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {metaError && (
              <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-800 p-3 text-xs text-red-700 dark:text-red-400">
                {metaError}
              </div>
            )}

            <div className="space-y-4">
              {[
                { key: "meta_app_id", label: "App ID", type: "text", placeholder: "Your Meta App ID" },
                { key: "meta_app_secret", label: "App Secret", type: "password", placeholder: "••••••••" },
                { key: "meta_page_access_token", label: "Page Access Token", type: "password", placeholder: "Paste your Meta page access token" },
                { key: "meta_webhook_verify_token", label: "Webhook Verify Token", type: "text", placeholder: "Your webhook verify token" },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key} className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">{label}</label>
                  <input
                    autoComplete="off"
                    type={type}
                    value={metaFormData[key]}
                    onChange={(e) => setMetaFormData((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsMetaModalOpen(false)}
                disabled={metaSubmitting}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConnectMeta}
                disabled={metaSubmitting}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all disabled:opacity-50"
              >
                {metaSubmitting ? "Saving..." : page.is_meta_connected ? "Update" : "Connect"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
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

      {/* Assign Subscription Modal */}
      {isAssignSubOpen && (
        <AssignSubscriptionModal
          pageId={pageId}
          pageName={page.page_name || page.page_username}
          onClose={() => setIsAssignSubOpen(false)}
          onSuccess={() => {
            setIsAssignSubOpen(false);
            refetch();
            queryClient.invalidateQueries({ queryKey: ["page-subscription-history", pageId] });
            queryClient.invalidateQueries({ queryKey: ["page-cost-summary", pageId] });
          }}
        />
      )}

      {/* Top Up Modal */}
      {isTopupOpen && (
        <TopupModal
          pageId={pageId}
          pageName={page.page_name || page.page_username}
          account={sub}
          onClose={() => setIsTopupOpen(false)}
          onDone={() => {
            setIsTopupOpen(false);
            refetch();
            queryClient.invalidateQueries({ queryKey: ["page-subscription-history", pageId] });
          }}
        />
      )}
      <ConfirmModal
        isOpen={isDisconnectOpen}
        onClose={() => { if (!disconnecting) setIsDisconnectOpen(false); }}
        onConfirm={handleDisconnectMeta}
        loading={disconnecting}
        title="Disconnect Meta?"
        subtitle="You can reconnect it later"
        confirmText={disconnecting ? "Disconnecting…" : "Disconnect"}
        message={`The bot stops replying on ${page?.page_name || "this page"} right away. The page is unsubscribed from the webhook and its stored access token and app secret are erased. Products, orders and the subscription are kept; use Connect to link it again.`}
      />
    </Layout>
  );
}
