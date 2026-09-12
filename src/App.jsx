import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import { pageMe, getBusinessProfileStatus } from "./api";
import { ApprovalJobProvider } from "./context/ApprovalJobContext";
import { logError } from "./logger";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Placeholder from "./pages/Placeholder";
import Login from "./pages/AdminPanel/Login";
import Pages from "./pages/AdminPanel/Pages";
import PageDetails from "./pages/AdminPanel/PageDetails";
import ConversationLogs from "./pages/AdminPanel/ConversationLogs";
import BundlePacks from "./pages/AdminPanel/BundlePacks";
import PageAccounts from "./pages/AdminPanel/PageAccounts";
import AdminSubscriptions from "./pages/AdminPanel/AdminSubscriptions";
import AdminSubscriptionHistory from "./pages/AdminPanel/AdminSubscriptionHistory";
import AdminRetentionSettings from "./pages/AdminPanel/AdminRetentionSettings";
import AdaptivePipeline from "./pages/AdminPanel/AdaptivePipeline";
import AdminProductUploadReview from "./pages/AdminPanel/AdminProductUploadReview";
import AdminProductsList from "./pages/AdminPanel/AdminProductsList";
import AdminProfile from "./pages/AdminPanel/AdminProfile";
import AdminActivityLog from "./pages/AdminPanel/AdminActivityLog";
import AdminLlmStats from "./pages/AdminPanel/AdminLlmStats";
import AdminTtfv from "./pages/AdminPanel/AdminTtfv";
import PageLogin from "./pages/PagePanel/PageLogin";
import PagePendingOrders from "./pages/PagePanel/PagePendingOrders";
import PagePreorders from "./pages/PagePanel/PagePreorders";
import PageSubscription from "./pages/PagePanel/PageSubscription";
import BusinessProfileForm from "./pages/PagePanel/BusinessProfileForm";
import ProductManagement from "./pages/PagePanel/ProductManagement";
import PageProducts from "./pages/PagePanel/PageProducts";
import PageStockRequests from "./pages/PagePanel/PageStockRequests";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("admin_token");
  return token ? children : <Navigate to="/auth/admin-secure-panel" replace />;
}

// Validates the page token against the backend on every entry into /page/* routes.
// Any route added inside this layout gets auth for free — no per-page logic needed.
function PageAuthLayout() {
  const token = localStorage.getItem("page_token");
  const [status, setStatus] = useState(token ? "checking" : "unauthorized");

  useEffect(() => {
    if (!token) return;
    pageMe()
      .then(() => setStatus("ok"))
      .catch(() => {
        localStorage.removeItem("page_token");
        localStorage.removeItem("page_refresh_token");
        localStorage.removeItem("page_username");
        localStorage.removeItem("page_name");
        localStorage.removeItem("page_business_complete");
        setStatus("unauthorized");
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (status === "checking") return <PageSpinner />;
  if (status === "unauthorized") return <Navigate to="/login" replace />;
  return <Outlet />;
}

// Ensures business info is filled before accessing any operational page.
// Routes that need this gate go inside this layout, under PageAuthLayout.
function PageBusinessLayout() {
  const navigate = useNavigate();
  const cached = localStorage.getItem("page_business_complete") === "1";
  const [allowed, setAllowed] = useState(cached);
  const [checking, setChecking] = useState(!cached);

  useEffect(() => {
    if (cached) return;
    getBusinessProfileStatus()
      .then((s) => {
        if (s?.is_complete) {
          localStorage.setItem("page_business_complete", "1");
          setAllowed(true);
        } else {
          navigate("/page/business-info", { replace: true });
        }
      })
      .catch(() => navigate("/page/business-info", { replace: true }))
      .finally(() => setChecking(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) return <PageSpinner />;
  if (!allowed) return null;
  return <Outlet />;
}

function PageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="w-8 h-8 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
    </div>
  );
}

function Protected({ title }) {
  return <ProtectedRoute><Placeholder title={title} /></ProtectedRoute>;
}

export default function App() {
  // Global error handler — forwards uncaught JS errors to backend docker logs
  useEffect(() => {
    const handler = (message, source, lineno, colno, error) => {
      logError("[GLOBAL] Uncaught error", {
        message: String(message),
        source,
        lineno,
        colno,
        stack: error?.stack,
      });
    };
    window.onerror = handler;
    return () => {
      window.onerror = null;
    };
  }, []);

  // Clear invalid/conflicting tokens on app start (don't validate via API - let components handle it)
  useEffect(() => {
    const adminToken = localStorage.getItem("admin_token");
    const pageToken = localStorage.getItem("page_token");

    // If both tokens exist, something is wrong - clear page token to prevent conflicts
    if (adminToken && pageToken) {
      localStorage.removeItem("page_token");
      localStorage.removeItem("page_username");
      localStorage.removeItem("page_name");
      localStorage.removeItem("page_business_complete");
    }
  }, []);

  return (
    <ApprovalJobProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<PageLogin />} />
        <Route path="/auth/admin-secure-panel" element={<Login />} />
        <Route path="/admin/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/admin/pages" element={<ProtectedRoute><Pages /></ProtectedRoute>} />
        <Route path="/admin/pages/:pageId" element={<ProtectedRoute><PageDetails /></ProtectedRoute>} />
        <Route path="/admin/pages/:pageId/conversations" element={<ProtectedRoute><ConversationLogs /></ProtectedRoute>} />
        <Route path="/admin/packages" element={<ProtectedRoute><BundlePacks /></ProtectedRoute>} />
        <Route path="/admin/page-accounts" element={<ProtectedRoute><PageAccounts /></ProtectedRoute>} />
        <Route path="/admin/subscriptions" element={<ProtectedRoute><AdminSubscriptions /></ProtectedRoute>} />
        <Route path="/admin/subscription-history" element={<ProtectedRoute><AdminSubscriptionHistory /></ProtectedRoute>} />
        <Route path="/admin/retention-settings" element={<ProtectedRoute><AdminRetentionSettings /></ProtectedRoute>} />
        <Route path="/admin/adaptive-pipeline" element={<ProtectedRoute><AdaptivePipeline /></ProtectedRoute>} />
        <Route path="/admin/product-uploads" element={<ProtectedRoute><AdminProductUploadReview /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute><AdminProductsList /></ProtectedRoute>} />
        <Route path="/admin/profile" element={<ProtectedRoute><AdminProfile /></ProtectedRoute>} />
        <Route path="/admin/activity-log" element={<ProtectedRoute><AdminActivityLog /></ProtectedRoute>} />
        <Route path="/admin/llm-stats" element={<ProtectedRoute><AdminLlmStats /></ProtectedRoute>} />
        <Route path="/admin/ttfv" element={<ProtectedRoute><AdminTtfv /></ProtectedRoute>} />
        {/* All /page/* routes — token validated once by PageAuthLayout */}
        <Route element={<PageAuthLayout />}>
          {/* Business info setup — open once authenticated (no business-gate here) */}
          <Route path="/page/business-info" element={<BusinessProfileForm isRequired={true} />} />

          {/* Every other page panel route — also requires business info to be filled */}
          <Route element={<PageBusinessLayout />}>
            <Route path="/page/dashboard" element={<Dashboard />} />
            <Route path="/page/pending-orders" element={<PagePendingOrders />} />
            <Route path="/page/preorders" element={<PagePreorders />} />
            <Route path="/page/subscription" element={<PageSubscription />} />
            <Route path="/page/business-info/edit" element={<BusinessProfileForm isRequired={false} />} />
            <Route path="/page/products" element={<PageProducts />} />
            <Route path="/page/stock-requests" element={<PageStockRequests />} />
            <Route path="/page/upload" element={<ProductManagement />} />
          </Route>
        </Route>
        <Route path="*" element={
          localStorage.getItem("admin_token")
            ? <Navigate to="/admin/dashboard" replace />
            : localStorage.getItem("page_token")
              ? <Navigate to="/page/dashboard" replace />
              : <Navigate to="/login" replace />
        } />
      </Routes>
    </BrowserRouter>
    </ApprovalJobProvider>
  );
}
