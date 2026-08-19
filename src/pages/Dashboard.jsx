import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchPages,
  fetchPageUploadsList,
  fetchPageProducts,
  fetchMySubscription,
} from "../api";
import Layout from "../components/Layout";
import OnboardingTour from "../components/OnboardingTour";
import { usePageAuthGuard } from "../hooks/useAuthGuard";
import { usePageMe } from "../hooks/usePageMe";

const isAdmin = () => !!localStorage.getItem("admin_token");
const isPageOwner = () => !!localStorage.getItem("page_token");

function SectionCard({ title, iconBg, icon, metrics, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className={`flex items-center justify-center w-11 h-11 rounded-xl flex-shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-white/80">{title}</h3>
      </div>
      <div className="border-t border-gray-100 dark:border-gray-800 mb-4" />
      <div className="flex items-stretch divide-x divide-gray-100 dark:divide-gray-800">
        {metrics.map((m) => (
          <div key={m.label} className="flex-1 px-3 first:pl-0 last:pr-0 text-center">
            <p className="text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading
                ? <span className="inline-block w-8 h-6 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
                : m.value ?? 0}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-tight">{m.label}</p>
            {m.dot && (
              <span className={`mt-1.5 inline-block w-1.5 h-1.5 rounded-full ${m.dot}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inactive
    </span>
  );
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function SkeletonRows({ cols, rows = 4 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i}>
      {Array.from({ length: cols }).map((__, j) => (
        <td key={j} className="px-5 py-3">
          <div className="h-4 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

function StatusBadge({ status }) {
  const statusColors = {
    draft: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
    submitted_for_review: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400",
    under_review: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    approved: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400",
    rejected: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
    enriching: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400",
    live: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
  };
  const colors = statusColors[status] || statusColors.draft;
  const statusLabels = {
    draft: "📝 Draft",
    submitted_for_review: "📤 Submitted",
    under_review: "👀 Reviewing",
    approved: "✅ Approved",
    rejected: "❌ Rejected",
    enriching: "⚡ Enriching",
    live: "🎉 Live"
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors}`}>
      {statusLabels[status] || status}
    </span>
  );
}

export default function Dashboard() {
  const userRole = isAdmin() ? "admin" : isPageOwner() ? "page" : null;
  const queryClient = useQueryClient();

  // Admin view
  if (userRole === "admin") {
    const navigate = useNavigate();

    useEffect(() => {
      const adminToken = localStorage.getItem("admin_token");
      if (!adminToken) {
        navigate("/login", { replace: true });
      }
    }, [navigate]);

    const pagesQ = useQuery({
      queryKey: ["pages"],
      queryFn: fetchPages,
      enabled: !!localStorage.getItem("admin_token")
    });
    const allPages = pagesQ.data?.items ?? [];
    const pages = allPages.slice(0, 6);

    const stats = {
      pagesTotal: allPages.length,
      pagesActive: allPages.filter((p) => p.is_active).length,
      pagesInactive: allPages.filter((p) => !p.is_active).length,
    };

    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Welcome! Here's an overview of your pages and submissions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SectionCard
              loading={pagesQ.isLoading}
              title="Pages"
              iconBg="bg-blue-50 dark:bg-blue-500/15"
              icon={<svg className="text-blue-500 dark:text-blue-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M8.50391 4.25C8.50391 3.83579 8.83969 3.5 9.25391 3.5H15.2777C15.4766 3.5 15.6674 3.57902 15.8081 3.71967L18.2807 6.19234C18.4214 6.333 18.5004 6.52376 18.5004 6.72268V16.75C18.5004 17.1642 18.1646 17.5 17.7504 17.5H16.248V17.4993H14.748V17.5H9.25391C8.83969 17.5 8.50391 17.1642 8.50391 16.75V4.25ZM14.748 19H9.25391C8.01126 19 7.00391 17.9926 7.00391 16.75V6.49854H6.24805C5.83383 6.49854 5.49805 6.83432 5.49805 7.24854V19.75C5.49805 20.1642 5.83383 20.5 6.24805 20.5H13.998C14.4123 20.5 14.748 20.1642 14.748 19.75L14.748 19ZM7.00391 4.99854V4.25C7.00391 3.00736 8.01127 2 9.25391 2H15.2777C15.8745 2 16.4468 2.23705 16.8687 2.659L19.3414 5.13168C19.7634 5.55364 20.0004 6.12594 20.0004 6.72268V16.75C20.0004 17.9926 18.9931 19 17.7504 19H16.248L16.248 19.75C16.248 20.9926 15.2407 22 13.998 22H6.24805C5.00541 22 3.99805 20.9926 3.99805 19.75V7.24854C3.99805 6.00589 5.00541 4.99854 6.24805 4.99854H7.00391Z"/></svg>}
              metrics={[
                { label: "Total", value: stats?.pagesTotal, dot: "bg-blue-400" },
                { label: "Active", value: stats?.pagesActive, dot: "bg-emerald-400" },
                { label: "Inactive", value: stats?.pagesInactive, dot: "bg-red-400" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Recent Pages</h3>
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Last 6</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-900/50 text-xs text-gray-600 dark:text-gray-400 font-medium uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 text-left">Page</th>
                      <th className="px-6 py-4 text-left">Username</th>
                      <th className="px-6 py-4 text-left">Status</th>
                      <th className="px-6 py-4 text-left">LLM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {pagesQ.isLoading
                      ? <SkeletonRows cols={4} />
                      : pages.length === 0
                        ? (
                          <tr>
                            <td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                              No pages yet
                            </td>
                          </tr>
                        )
                        : pages.map((p) => (
                          <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                            <td className="px-6 py-4 font-medium text-gray-900 dark:text-white truncate max-w-[150px]">{p.page_name}</td>
                            <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{p.page_username}</td>
                            <td className="px-6 py-4"><Badge active={p.is_active} /></td>
                            <td className="px-6 py-4">
                              {p.llm_enabled
                                ? <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400"><span className="w-1.5 h-1.5 rounded-full bg-green-500" />On</span>
                                : <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400"><span className="w-1.5 h-1.5 rounded-full bg-gray-400" />Off</span>
                              }
                            </td>
                          </tr>
                        ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Page owner view
  if (userRole === "page") {
    usePageAuthGuard();
    const meQ = usePageMe();

    const uploadsQ = useQuery({
      queryKey: ["page-uploads"],
      queryFn: () => fetchPageUploadsList(0, 1000),
      enabled: !!localStorage.getItem("page_token")
    });

    const productsQ = useQuery({
      queryKey: ["page-products"],
      queryFn: () => fetchPageProducts(0, 100),
      enabled: !!localStorage.getItem("page_token")
    });

    const subscriptionQ = useQuery({
      queryKey: ["my-subscription"],
      queryFn: fetchMySubscription,
      enabled: !!localStorage.getItem("page_token"),
      refetchInterval: 5 * 60 * 1000,
    });

    const uploads = uploadsQ.data?.data ?? [];
    const products = productsQ.data?.data?.items ?? [];

    // Compute hours until subscription expiry. Warning banner fires under 12h.
    const subscription = subscriptionQ.data;
    let hoursUntilExpiry = null;
    let subscriptionExpired = false;
    if (subscription?.server_paid_until) {
      const expiryMs = new Date(subscription.server_paid_until).getTime();
      if (!Number.isNaN(expiryMs)) {
        const diffMs = expiryMs - Date.now();
        hoursUntilExpiry = diffMs / (1000 * 60 * 60);
        subscriptionExpired = diffMs <= 0;
      }
    }
    const messagesRemaining = subscription?.messages_remaining;
    const lowMessages = (
      !subscriptionExpired
      && typeof messagesRemaining === "number"
      && messagesRemaining > 0
      && messagesRemaining <= 10
    );

    const stats = {
      totalDrafts: uploads.filter((u) => u.submission_status === "draft").length,
      totalSubmitted: uploads.filter((u) => u.submission_status === "submitted_for_review").length,
      totalApproved: uploads.filter((u) => u.submission_status === "approved").length,
      totalLive: products.length,
      totalRejected: uploads.filter((u) => u.submission_status === "rejected").length,
    };

    return (
      <Layout>
        <div className="space-y-6">
          <OnboardingTour />
          {subscriptionExpired && (
            <div className="rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 p-5 flex items-start gap-4 shadow-sm">
              <svg className="w-5 h-5 text-red-600 dark:text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-900 dark:text-red-100">Subscription expired</p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                  Your bot is silenced until admin renews your plan. Customer messages won't be answered.
                </p>
              </div>
            </div>
          )}
          {lowMessages && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-5 flex items-start gap-4 shadow-sm">
              <svg className="w-5 h-5 text-amber-600 dark:text-amber-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">Message quota running low</p>
                <p className="text-sm text-amber-800 dark:text-amber-200 mt-1">
                  Only {messagesRemaining} message{messagesRemaining === 1 ? "" : "s"} left on your plan. Ask admin to top up — the bot goes silent when it hits zero.
                </p>
              </div>
            </div>
          )}
          {!subscriptionExpired && hoursUntilExpiry !== null && hoursUntilExpiry <= 12 && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-5 flex items-start gap-4 shadow-sm">
              <svg className="w-5 h-5 text-amber-600 dark:text-amber-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">Subscription ending soon</p>
                <p className="text-sm text-amber-800 dark:text-amber-200 mt-1">
                  Your plan expires in about {Math.max(1, Math.round(hoursUntilExpiry))} hour{Math.round(hoursUntilExpiry) === 1 ? "" : "s"}. Ask admin to renew before it runs out — the bot silences immediately at expiry.
                </p>
              </div>
            </div>
          )}
          {meQ.isSuccess && meQ.data && !meQ.data.is_meta_connected && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-5 flex items-start gap-4 shadow-sm">
              <svg className="w-5 h-5 text-amber-600 dark:text-amber-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">Meta Connection Pending</p>
                <p className="text-sm text-amber-800 dark:text-amber-200 mt-1">
                  Your Messenger integration is still pending. Contact the admin to connect Meta before you can start selling.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Overview of your products and submissions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SectionCard
              loading={uploadsQ.isLoading}
              title="Product Submissions"
              iconBg="bg-blue-50 dark:bg-blue-500/15"
              icon={<svg className="text-blue-500 dark:text-blue-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>}
              metrics={[
                { label: "Drafts", value: stats.totalDrafts },
                { label: "Submitted", value: stats.totalSubmitted },
                { label: "Approved", value: stats.totalApproved },
              ]}
            />
            <SectionCard
              loading={productsQ.isLoading}
              title="Live Products"
              iconBg="bg-emerald-50 dark:bg-emerald-500/15"
              icon={<svg className="text-emerald-500 dark:text-emerald-400 w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/></svg>}
              metrics={[
                { label: "Total", value: stats.totalLive },
                { label: "Rejected", value: stats.totalRejected },
              ]}
            />
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] shadow-sm">
            <div className="mb-5">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Quick Actions</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Get started with these common tasks</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="/page/products"
                className="flex items-center justify-center px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-500/10 hover:border-blue-300 dark:hover:border-blue-500/30 transition-colors text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-blue-700 dark:hover:text-blue-400"
              >
                📦 Manage Products
              </a>
              <a
                href="/page/business-info"
                className="flex items-center justify-center px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-purple-500/10 hover:border-purple-300 dark:hover:border-purple-500/30 transition-colors text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-purple-700 dark:hover:text-purple-400"
              >
                🏢 Business Info
              </a>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return <Layout><div className="text-center py-12">Not authorized</div></Layout>;
}
