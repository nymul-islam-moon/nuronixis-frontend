import PageAvatar from "../../components/PageAvatar";
import Layout from "../../components/Layout";
import AssignSubscriptionModal from "../../components/AssignSubscriptionModal";
import TopupModal from "../../components/TopupModal";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert } from "../../components/Alert";
import { usePageDetails } from "../../hooks/usePageDetails";
import { StatBox, fmtDate } from "./PageDetailsParts";
import MetaConnectionSection from "./PageDetails/MetaConnectionSection";
import SubscriptionSection from "./PageDetails/SubscriptionSection";
import WorkersSection from "./PageDetails/WorkersSection";
import PurchaseHistorySection from "./PageDetails/PurchaseHistorySection";
import DeletePermissionSection from "./PageDetails/DeletePermissionSection";
import ResetPasswordModal from "./PageDetails/ResetPasswordModal";

export default function PageDetails() {
  const d = usePageDetails();
  const { pageId, navigate, queryClient, isDisconnectOpen, setIsDisconnectOpen, disconnecting, setIsResetModalOpen, setResetResult, isAssignSubOpen, setIsAssignSubOpen, isTopupOpen, setIsTopupOpen, actionError, isLoading, isError, refetch, page, sub, serverDaysLeft, bundle, productsCount, handleDisconnectMeta } = d;

  return (
    <Layout>
      <div className="mx-auto max-w-4xl pb-12">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
          <div>
            <button
              onClick={() => navigate("/console/pages")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all mb-3"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Pages
            </button>
            <h1 className="flex items-center gap-3 sm:gap-4 text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight break-words">
              {!isLoading && (
                <PageAvatar name={page.page_name} url={page.profile_picture_url} className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl" textClass="text-2xl" />
              )}
              {isLoading ? "Loading..." : page.page_name || "Unnamed Page"}
            </h1>
            {page.page_username && (
              <p className="mt-1 text-sm font-mono text-slate-500 dark:text-slate-400">{page.page_username}</p>
            )}
          </div>

          {!isLoading && !isError && (
            <div className="flex w-full flex-col gap-2 shrink-0 sm:w-auto sm:items-end">
              <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3 sm:flex">
                <button
                  onClick={() => setIsAssignSubOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-all"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Assign Subscription
                </button>
                <button
                  onClick={() => setIsTopupOpen(true)}
                  disabled={!bundle}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 text-xs font-bold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  title={!bundle ? "Assign a subscription first" : "Add messages or product slots to the current plan"}
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Top Up
                </button>
                <button
                  onClick={() => { setResetResult(null); setIsResetModalOpen(true); }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 text-xs font-bold rounded-xl transition-all"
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
              onClick={() => navigate("/console")}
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
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatBox label="Products" value={productsCount} />
              <StatBox label="Orders completed" value={(page.orders?.completed ?? 0).toLocaleString()} />
              <StatBox label="Satisfied customers" value={(page.orders?.customers_completed ?? 0).toLocaleString()} />
              <StatBox
                label="Days Left"
                value={serverDaysLeft !== null ? `${serverDaysLeft}d` : "—"}
              />
              <div className="col-span-2 lg:col-span-1"><StatBox label="Member Since" value={fmtDate(page.created_at)} /></div>
            </div>

            <MetaConnectionSection d={d} />
            <SubscriptionSection d={d} />
            <WorkersSection d={d} />
            <PurchaseHistorySection d={d} />
            <DeletePermissionSection d={d} />

          </div>
        )}
      </div>

      <ResetPasswordModal d={d} />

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
        message={`The bot stops replying on ${page?.page_name || "this page"} right away. The page is unsubscribed from the webhook and its stored access token and app secret are erased. Products, orders and the subscription are kept; the page owner can connect it again from their dashboard.`}
      />
    </Layout>
  );
}
