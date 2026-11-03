import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import { pageMe, getBusinessProfileStatus } from "./api";
import { ApprovalJobProvider } from "./context/ApprovalJobContext";
import { DarkModeProvider } from "./context/DarkModeContext";
import { logError } from "./logger";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Placeholder from "./pages/Placeholder";
import TermsCondition from "./pages/TermsCondition";
import NotFound from "./pages/NotFound";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import DataDeletion from "./pages/DataDeletion";
import MetaReview from "./pages/MetaReview";
import Login from "./pages/AdminPanel/Login";
import Pages from "./pages/AdminPanel/Pages";
import PageDetails from "./pages/AdminPanel/PageDetails";
import BundlePacks from "./pages/AdminPanel/BundlePacks";
import PageAccounts from "./pages/AdminPanel/PageAccounts";
import AdminSubscriptions from "./pages/AdminPanel/AdminSubscriptions";
import AdminCustomers from "./pages/AdminPanel/AdminCustomers";
import DeletionRequests from "./pages/AdminPanel/DeletionRequests";
import Managers from "./pages/AdminPanel/Managers";
import ManagerRequests from "./pages/AdminPanel/ManagerRequests";
import ManagerPages from "./pages/ManagerPanel/ManagerPages";
import ManagerPageDetails from "./pages/ManagerPanel/ManagerPageDetails";
import ManagerPackages from "./pages/ManagerPanel/ManagerPackages";
import ManagerRequestsList from "./pages/ManagerPanel/ManagerRequestsList";
import ManagerProfile from "./pages/ManagerPanel/ManagerProfile";
import AdaptivePipeline from "./pages/AdminPanel/AdaptivePipeline";
import AdminProductUploadReview from "./pages/AdminPanel/AdminProductUploadReview";
import AdminProductsList from "./pages/AdminPanel/AdminProductsList";
import AdminProfile from "./pages/AdminPanel/AdminProfile";
import AdminTtfv from "./pages/AdminPanel/AdminTtfv";
import AdminLegalPages from "./pages/AdminPanel/AdminLegalPages";
import Attributes from "./pages/AdminPanel/Attributes";
import SystemMonitor from "./pages/AdminPanel/SystemMonitor";
import PageLogin from "./pages/PagePanel/PageLogin";
import PageOrders from "./pages/PagePanel/PageOrders";
import WaitingCustomers from "./pages/PagePanel/WaitingCustomers";
import FlaggedCustomers from "./pages/PagePanel/FlaggedCustomers";
import PagePrivacy from "./pages/PagePanel/PagePrivacy";
import PageSubscription from "./pages/PagePanel/PageSubscription";
import BusinessProfileForm from "./pages/PagePanel/BusinessProfileForm";
import ProductManagement from "./pages/PagePanel/ProductManagement";
import PageProducts from "./pages/PagePanel/PageProducts";
import MetaSelectPage from "./pages/PagePanel/MetaSelectPage";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("admin_token");
  if (!token) return <Navigate to="/auth/admin-secure-panel" replace />;
  // A manager account has its own screens; the admin ones answer 403 for it anyway.
  if (localStorage.getItem("admin_role") === "manager") return <Navigate to="/manager/pages" replace />;
  return children;
}

function ManagerRoute({ children }) {
  const token = localStorage.getItem("admin_token");
  if (!token) return <Navigate to="/auth/admin-secure-panel" replace />;
  if (localStorage.getItem("admin_role") !== "manager") return <Navigate to="/admin/dashboard" replace />;
  return children;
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
  if (status === "unauthorized") return <Navigate to="/page/login" replace />;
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
    // Async errors (a failed await nobody caught) never reach onerror.
    const onRejection = (event) => {
      const reason = event.reason;
      logError("[GLOBAL] Unhandled promise rejection", {
        message: String(reason?.message || reason),
        stack: reason?.stack,
      });
    };
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.onerror = null;
      window.removeEventListener("unhandledrejection", onRejection);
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
    <BrowserRouter>
      <ApprovalJobProvider>
      <DarkModeProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/terms-of-service" element={<TermsCondition />} />
        <Route path="/terms-condition" element={<TermsCondition />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/data-deletion" element={<DataDeletion />} />
        <Route path="/meta-review" element={<MetaReview />} />
        <Route path="/page/login" element={<PageLogin />} />
        {/* Old page-login URL — kept so bookmarks and shared links still work. */}
        <Route path="/login" element={<Navigate to="/page/login" replace />} />
        <Route path="/auth/admin-secure-panel" element={<Login />} />
        <Route path="/admin/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/admin/pages" element={<ProtectedRoute><Pages /></ProtectedRoute>} />
        <Route path="/admin/pages/:pageId" element={<ProtectedRoute><PageDetails /></ProtectedRoute>} />
        <Route path="/admin/packages" element={<ProtectedRoute><BundlePacks /></ProtectedRoute>} />
        <Route path="/admin/page-accounts" element={<ProtectedRoute><PageAccounts /></ProtectedRoute>} />
        <Route path="/admin/subscriptions" element={<ProtectedRoute><AdminSubscriptions /></ProtectedRoute>} />
        <Route path="/admin/customers" element={<ProtectedRoute><AdminCustomers /></ProtectedRoute>} />
        <Route path="/admin/deletion-requests" element={<ProtectedRoute><DeletionRequests /></ProtectedRoute>} />
        <Route path="/admin/managers" element={<ProtectedRoute><Managers /></ProtectedRoute>} />
        <Route path="/admin/manager-requests" element={<ProtectedRoute><ManagerRequests /></ProtectedRoute>} />
        <Route path="/manager/pages" element={<ManagerRoute><ManagerPages /></ManagerRoute>} />
        <Route path="/manager/pages/:pageId" element={<ManagerRoute><ManagerPageDetails /></ManagerRoute>} />
        <Route path="/manager/packages" element={<ManagerRoute><ManagerPackages /></ManagerRoute>} />
        <Route path="/manager/requests" element={<ManagerRoute><ManagerRequestsList /></ManagerRoute>} />
        <Route path="/manager/profile" element={<ManagerRoute><ManagerProfile /></ManagerRoute>} />
        <Route path="/admin/adaptive-pipeline" element={<ProtectedRoute><AdaptivePipeline /></ProtectedRoute>} />
        <Route path="/admin/product-uploads" element={<ProtectedRoute><AdminProductUploadReview /></ProtectedRoute>} />
        <Route path="/admin/attributes" element={<ProtectedRoute><Attributes /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute><AdminProductsList /></ProtectedRoute>} />
        <Route path="/admin/profile" element={<ProtectedRoute><AdminProfile /></ProtectedRoute>} />
        <Route path="/admin/ttfv" element={<ProtectedRoute><AdminTtfv /></ProtectedRoute>} />
        {/* N60 — the old System Settings page: server info now lives in System Monitor */}
        <Route path="/admin/settings" element={<Navigate to="/admin/system?tab=server" replace />} />
        <Route path="/admin/legal" element={<ProtectedRoute><AdminLegalPages /></ProtectedRoute>} />
        <Route path="/admin/system" element={<ProtectedRoute><SystemMonitor /></ProtectedRoute>} />
        {/* All /page/* routes — token validated once by PageAuthLayout */}
        <Route element={<PageAuthLayout />}>
          {/* Business info setup — open once authenticated (no business-gate here) */}
          <Route path="/page/business-info" element={<BusinessProfileForm isRequired={true} />} />
          {/* Facebook Page picker after Facebook Login — reachable before business info is filled */}
          <Route path="/page/meta/select-page" element={<MetaSelectPage />} />

          {/* Every other page panel route — also requires business info to be filled */}
          <Route element={<PageBusinessLayout />}>
            <Route path="/page/dashboard" element={<Dashboard />} />
            <Route path="/page/orders" element={<PageOrders />} />
            <Route path="/page/waiting" element={<WaitingCustomers />} />
            <Route path="/page/flagged" element={<FlaggedCustomers />} />
            <Route path="/page/privacy-data" element={<PagePrivacy />} />
            <Route path="/page/subscription" element={<PageSubscription />} />
            <Route path="/page/business-info/edit" element={<BusinessProfileForm isRequired={false} />} />
            <Route path="/page/products" element={<PageProducts />} />
            <Route path="/page/upload" element={<ProductManagement />} />
          </Route>
        </Route>
        <Route path="*" element={
          localStorage.getItem("admin_token")
            ? <Navigate to="/admin/dashboard" replace />
            : localStorage.getItem("page_token")
              ? <Navigate to="/page/dashboard" replace />
              : <NotFound />
        } />
      </Routes>
      </DarkModeProvider>
      </ApprovalJobProvider>
    </BrowserRouter>
  );
}
