import { useQuery } from "@tanstack/react-query";
import PageAvatar from "../components/PageAvatar";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchPages } from "../api";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import OnboardingTour from "../components/OnboardingTour";
import MetaConnectionCard from "../components/MetaConnectionCard";
import { ErrorAlert, InfoAlert, SuccessAlert } from "../components/Alert";
import { usePageMe } from "../hooks/usePageMe";
import { usePageProducts } from "../hooks/usePageProducts";
import { usePageUploads } from "../hooks/usePageUploads";
import { useSubscription } from "../hooks/useSubscription";
import { QK } from "../lib/queryKeys";
import { extractList } from "../lib/apiHelpers";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

const isAdmin = () => !!localStorage.getItem("admin_token");
const isPageOwner = () => !!localStorage.getItem("page_token");

function SectionCard({ title, icon, metrics, loading }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-xl shadow-slate-200/40 dark:shadow-none transition-all duration-300 hover:border-slate-300 dark:hover:border-slate-700">
      <div className="flex items-center gap-3.5 mb-6">
        <div className="p-2.5 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0">
          {icon}
        </div>
        <h3 className="text-sm font-extrabold tracking-wide text-slate-800 dark:text-white uppercase">{title}</h3>
      </div>
      
      <div className="grid grid-cols-3 gap-2 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80">
        {metrics.map((m, idx) => (
          <div key={m.label || idx} className="text-center px-1">
            <p className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              {loading ? (
                <span className="inline-block w-8 h-6 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
              ) : (
                m.value ?? 0
              )}
            </p>
            <p className="mt-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              {m.label}
            </p>
            {m.dot && (
              <span className={`mt-2 inline-block w-2 h-2 rounded-full ${m.dot}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 dark:bg-slate-800/60 dark:text-slate-400 border border-slate-200 dark:border-slate-700/50">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
      Inactive
    </span>
  );
}

function SkeletonRows({ cols, rows = 4 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-slate-100 dark:border-slate-800/50">
      {Array.from({ length: cols }).map((__, j) => (
        <td key={j} className="px-6 py-4">
          <div className="h-4 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

// Result of the Facebook connection flow (?meta=&reason= set by the backend).
const META_NOTICES = {
  connected: { kind: "success", text: "Your Facebook Page is connected." },
  cancelled: { kind: "info", text: "Facebook connection was cancelled." },
  no_pages: { kind: "error", text: "No Facebook Page found where you have full control. Make sure you are an admin of the Page." },
  page_taken: { kind: "error", text: "This Facebook Page is already connected to another Nuronixis account. Contact support." },
  state_invalid: { kind: "error", text: "The connection link expired. Please try again." },
  subscribe_failed: { kind: "error", text: "Page connected, but message delivery setup failed. Click Reconnect." },
  facebook_error: { kind: "error", text: "Facebook returned an error. Please try again." },
};

function readMetaNotice() {
  const params = new URLSearchParams(window.location.search);
  const meta = params.get("meta");
  if (!meta) return null;
  if (meta === "error") return META_NOTICES[params.get("reason")] || META_NOTICES.facebook_error;
  return META_NOTICES[meta] || META_NOTICES.facebook_error;
}

export default function Dashboard() {
  const userRole = isAdmin() ? "admin" : isPageOwner() ? "page" : null;
  const navigate = useNavigate();

  // All hooks below run unconditionally on every render (Rules of Hooks) —
  // each one self-gates via its own `enabled: ...token check` (queries) or
  // an internal `if (userRole !== ...) return` (effects), so calling them
  // for the "wrong" role is a safe no-op rather than a real side effect.

  useEffect(() => {
    if (userRole !== "admin") return;
    const adminToken = localStorage.getItem("admin_token");
    if (!adminToken) {
      navigate("/page/login", { replace: true });
    }
  }, [userRole, navigate]);

  const pagesQ = useQuery({
    queryKey: QK.ADMIN_PAGES,
    queryFn: fetchPages,
    enabled: userRole === "admin" && !!localStorage.getItem("admin_token"),
  });

  // Page-owner auth guard — inlined from usePageAuthGuard() rather than
  // calling that hook directly, since it unconditionally redirects to
  // /page/login when page_token is absent (which is always true for an admin
  // session) — that redirect must only run for userRole === "page".
  const meQ = usePageMe();
  useEffect(() => {
    if (userRole !== "page") return;
    if (!localStorage.getItem("page_token")) {
      navigate("/page/login", { replace: true });
      return;
    }
    if (meQ.error?.message === "UNAUTHORIZED") {
      localStorage.removeItem("page_token");
      localStorage.removeItem("page_username");
      localStorage.removeItem("page_business_complete");
      navigate("/page/login", { replace: true });
    }
  }, [userRole, meQ.error, navigate]);

  // Read once on mount, then drop ?meta/&reason from the URL so a refresh doesn't repeat it.
  const [metaNotice] = useState(readMetaNotice);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("meta")) return;
    params.delete("meta");
    params.delete("reason");
    const rest = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""));
  }, []);

  const { uploads, isLoading: uploadsLoading } = usePageUploads();
  const { products } = usePageProducts();
  const { subscription, hoursUntilExpiry, isExpired: subscriptionExpired, isLowMessages: lowMessages, messagesRemaining } = useSubscription();

  // Admin View
  if (userRole === "admin") {
    const allPages = extractList(pagesQ.data);
    const pages = allPages.slice(0, 6);

    // Admin dashboard stat card — "Active" means the page currently holds an
    // active subscription (subscription_state === "active"). "Inactive" is
    // every other state combined (inactive / grace / halted / no account) —
    // i.e. any page that is NOT presently under a live paying subscription.
    // This keeps Active + Inactive = Total by construction.
    const stats = {
      pagesTotal: allPages.length,
      pagesActive: allPages.filter((p) => p.subscription_state === "active").length,
      pagesInactive: allPages.filter((p) => p.subscription_state !== "active").length,
    };

    return (
      <Layout>
        <div className="max-w-7xl mx-auto space-y-8 pb-12">
          {/* Header Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-8 text-white shadow-2xl">
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3.5 py-1 text-xs font-semibold text-brand-300 border border-brand-500/30 mb-3">
                System Overview
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Admin Dashboard</h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                Monitor registered page connections, AI availability, and overall merchant system status.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SectionCard
              loading={pagesQ.isLoading}
              title="Connected Pages"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              }
              metrics={[
                { label: "Total", value: stats.pagesTotal, dot: "bg-brand-500" },
                { label: "Active", value: stats.pagesActive, dot: "bg-emerald-500" },
                { label: "Inactive", value: stats.pagesInactive, dot: "bg-rose-500" },
              ]}
            />
          </div>

          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/20">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Pages</h3>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                Latest 6
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/80 text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Page Name</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">LLM Status</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {pagesQ.isLoading ? (
                    <SkeletonRows cols={4} />
                  ) : pages.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-sm font-semibold text-slate-400 dark:text-slate-500">
                        No pages registered yet
                      </td>
                    </tr>
                  ) : (
                    pages.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900 dark:text-white truncate max-w-[220px]">
                          <span className="flex items-center gap-3">
                            <PageAvatar name={p.page_name} url={p.profile_picture_url} className="w-8 h-8 rounded-full" textClass="text-sm" />
                            <span className="truncate">{p.page_name}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge active={p.is_active} />
                        </td>
                        <td className="px-6 py-4">
                          {p.llm_enabled ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300 border border-brand-200 dark:border-brand-800/50">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                              Enabled
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              Disabled
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <KebabMenu items={[{ label: "View", onClick: () => navigate(`/admin/pages/${p.id}`) }]} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Page Owner View
  if (userRole === "page") {
    const stats = {
      totalDrafts: uploads.filter((u) => u.review_status === "pending").length,
      totalSubmitted: uploads.filter((u) => u.review_status === "submitted").length,
      totalApproved: uploads.filter((u) => u.review_status === "live").length,
      totalLive: products.length,
      totalRejected: uploads.filter((u) => u.review_status === "rejected").length,
    };

    return (
      <Layout>
        <div className="max-w-7xl mx-auto space-y-8 pb-12">
          <OnboardingTour />

          {/* Header Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-8 text-white shadow-2xl">
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3 py-1 text-xs font-semibold text-brand-300 border border-brand-500/30 mb-3">
                Merchant Overview
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">Store Dashboard</h1>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Monitor live products, track catalog updates, and manage your store automation parameters.
              </p>
            </div>
          </div>

          {/* Status Banners */}
          {subscriptionExpired && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/90 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-start gap-3.5 shadow-sm">
              <svg className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-bold text-rose-900 dark:text-rose-200">Subscription Expired</p>
                <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300/80">
                  Your automated assistant is currently paused. Please contact your administrator to renew your plan.
                </p>
              </div>
            </div>
          )}

          {metaNotice?.kind === "success" && <SuccessAlert message={metaNotice.text} />}
          {metaNotice?.kind === "info" && <InfoAlert message={metaNotice.text} />}
          {metaNotice?.kind === "error" && <ErrorAlert message={metaNotice.text} />}

          {lowMessages && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/90 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3.5 shadow-sm">
              <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-bold text-amber-900 dark:text-amber-200">Message Quota Low</p>
                <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300/80">
                  Only {messagesRemaining} message{messagesRemaining === 1 ? "" : "s"} left on your current balance. Please top up soon to keep auto-responses active.
                </p>
              </div>
            </div>
          )}

          {!subscriptionExpired && hoursUntilExpiry !== null && hoursUntilExpiry <= 12 && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/90 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3.5 shadow-sm">
              <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-bold text-amber-900 dark:text-amber-200">Subscription Ending Soon</p>
                <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300/80">
                  Your plan expires in approximately {Math.max(1, Math.round(hoursUntilExpiry))} hour{Math.round(hoursUntilExpiry) === 1 ? "" : "s"}. Renew promptly to prevent service interruptions.
                </p>
              </div>
            </div>
          )}

          {meQ.isSuccess && meQ.data && (
            <MetaConnectionCard me={meQ.data} onChanged={meQ.refetch} />
          )}

          {/* Meta connected + subscription active but llm_enabled is still
              false — the only thing that can cause that combination is the
              admin manually turning the bot off for this page. */}
          {meQ.isSuccess && meQ.data && meQ.data.is_meta_connected && !meQ.data.llm_enabled
            && subscription?.subscription_state === "active" && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/90 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-start gap-3.5 shadow-sm">
              <svg className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              <div>
                <p className="font-bold text-rose-900 dark:text-rose-200">{APP_NAME} Turned Off</p>
                <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300/80">
                  Your automated assistant has been manually turned off by the administrator and will not reply to customer messages. Contact your administrator to turn it back on.
                </p>
              </div>
            </div>
          )}

          {/* Message-logging transparency notice — conversation_log_enabled
              is off by default platform-wide and never silently on; this
              is the one place the page owner is told, whenever it's true
              for their page (admin-toggled, usually for debugging a
              specific issue). Informational, not an error/warning color. */}
          {meQ.isSuccess && meQ.data && meQ.data.conversation_log_enabled && (
            <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/90 dark:bg-blue-950/40 p-4 text-sm text-blue-800 dark:text-blue-300 flex items-start gap-3.5 shadow-sm">
              <svg className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <div>
                <p className="font-bold text-blue-900 dark:text-blue-200">Message Logging Is On</p>
                <p className="mt-0.5 text-xs text-blue-700 dark:text-blue-300/80">
                  Conversation logging is currently enabled for this page — inbound and outbound
                  customer messages are being recorded. This is off by default and was turned on
                  by your administrator. Contact them if you have questions or want it turned off.
                </p>
              </div>
            </div>
          )}

          {/* Section Analytics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SectionCard
              loading={uploadsLoading}
              title="Product Submissions"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              }
              metrics={[
                { label: "Drafts", value: stats.totalDrafts, dot: "bg-amber-400" },
                { label: "Submitted", value: stats.totalSubmitted, dot: "bg-blue-400" },
                { label: "Approved", value: stats.totalApproved, dot: "bg-emerald-400" },
              ]}
            />

            <SectionCard
              loading={false}
              title="Catalog & Status"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              }
              metrics={[
                { label: "Live Items", value: stats.totalLive, dot: "bg-emerald-500" },
                { label: "Rejected", value: stats.totalRejected, dot: "bg-rose-500" },
                { label: "Total Uploads", value: uploads.length, dot: "bg-brand-500" },
              ]}
            />
          </div>

          {/* Quick Actions Panel */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-xl shadow-slate-200/40 dark:shadow-none">
            <div className="mb-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Quick Actions</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Manage your shop catalog and business configuration directly.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <a
                href="/page/products"
                className="group flex items-center justify-between p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-500/5 transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 group-hover:scale-110 transition-transform">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      Manage Products
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">View catalog, add inventory, update pricing</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-slate-400 group-hover:text-brand-500 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </a>

              <a
                href="/page/business-info"
                className="group flex items-center justify-between p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-500/5 transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 group-hover:scale-110 transition-transform">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      Business Setup
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Delivery fees, payment channels, policies</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-slate-400 group-hover:text-brand-500 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-[60vh] flex items-center justify-center text-center p-6">
        <div className="max-w-md space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m0 0h.01M12 9v4m-7 4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Unauthorized Access</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            You do not have permission to access this dashboard. Please log in with a valid account.
          </p>
        </div>
      </div>
    </Layout>
  );
}