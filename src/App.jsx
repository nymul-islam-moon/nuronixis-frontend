import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import { pageMe, getBusinessProfileStatus } from "./api";
import { ApprovalJobProvider } from "./context/ApprovalJobContext";
import { DarkModeProvider } from "./context/DarkModeContext";
import { logError } from "./logger";
import Placeholder from "./pages/Placeholder";
import NotFound from "./pages/NotFound";

// Every screen loads on demand, so a page downloads only the code it opens.
const Home = lazy(() => import("./pages/Home"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const TermsCondition = lazy(() => import("./pages/TermsCondition"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const DataDeletion = lazy(() => import("./pages/DataDeletion"));
const MetaReview = lazy(() => import("./pages/MetaReview"));
const Login = lazy(() => import("./pages/AdminPanel/Login"));
const Pages = lazy(() => import("./pages/AdminPanel/Pages"));
const PageDetails = lazy(() => import("./pages/AdminPanel/PageDetails"));
const BundlePacks = lazy(() => import("./pages/AdminPanel/BundlePacks"));
const PageAccounts = lazy(() => import("./pages/AdminPanel/PageAccounts"));
const AdminSubscriptions = lazy(() => import("./pages/AdminPanel/AdminSubscriptions"));
const AdminCustomers = lazy(() => import("./pages/AdminPanel/AdminCustomers"));
const DeletionRequests = lazy(() => import("./pages/AdminPanel/DeletionRequests"));
const Managers = lazy(() => import("./pages/AdminPanel/Managers"));
const ManagerRequests = lazy(() => import("./pages/AdminPanel/ManagerRequests"));
const ManagerPages = lazy(() => import("./pages/ManagerPanel/ManagerPages"));
const ManagerPageDetails = lazy(() => import("./pages/ManagerPanel/ManagerPageDetails"));
const ManagerPackages = lazy(() => import("./pages/ManagerPanel/ManagerPackages"));
const ManagerRequestsList = lazy(() => import("./pages/ManagerPanel/ManagerRequestsList"));
const ManagerProfile = lazy(() => import("./pages/ManagerPanel/ManagerProfile"));
const AdaptivePipeline = lazy(() => import("./pages/AdminPanel/AdaptivePipeline"));
const AdminProductUploadReview = lazy(() => import("./pages/AdminPanel/AdminProductUploadReview"));
const AdminProductsList = lazy(() => import("./pages/AdminPanel/AdminProductsList"));
const AdminProfile = lazy(() => import("./pages/AdminPanel/AdminProfile"));
const AdminTtfv = lazy(() => import("./pages/AdminPanel/AdminTtfv"));
const AdminLegalPages = lazy(() => import("./pages/AdminPanel/AdminLegalPages"));
const Attributes = lazy(() => import("./pages/AdminPanel/Attributes"));
const AiApi = lazy(() => import("./pages/AdminPanel/AiApi"));
const Notifications = lazy(() => import("./pages/Notifications"));
const SystemMonitor = lazy(() => import("./pages/AdminPanel/SystemMonitor"));
const PageLogin = lazy(() => import("./pages/PagePanel/PageLogin"));
const PageOrders = lazy(() => import("./pages/PagePanel/PageOrders"));
const WaitingCustomers = lazy(() => import("./pages/PagePanel/WaitingCustomers"));
const Messages = lazy(() => import("./pages/PagePanel/Messages"));
const FlaggedCustomers = lazy(() => import("./pages/PagePanel/FlaggedCustomers"));
const PagePrivacy = lazy(() => import("./pages/PagePanel/PagePrivacy"));
const PageSubscription = lazy(() => import("./pages/PagePanel/PageSubscription"));
const BusinessProfileForm = lazy(() => import("./pages/PagePanel/BusinessProfileForm"));
const ProductManagement = lazy(() => import("./pages/PagePanel/ProductManagement"));
const PageProducts = lazy(() => import("./pages/PagePanel/PageProducts"));
const MetaSelectPage = lazy(() => import("./pages/PagePanel/MetaSelectPage"));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-brand-500" />
    </div>
  );
}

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
      <Suspense fallback={<RouteFallback />}>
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
        <Route path="/admin/ai-api" element={<ProtectedRoute><AiApi /></ProtectedRoute>} />
        <Route path="/admin/notifications" element={<ProtectedRoute><Notifications role="admin" /></ProtectedRoute>} />
        <Route path="/manager/notifications" element={<ManagerRoute><Notifications role="manager" /></ManagerRoute>} />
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
            <Route path="/page/messages" element={<Messages />} />
            <Route path="/page/waiting" element={<WaitingCustomers />} />
            <Route path="/page/flagged" element={<FlaggedCustomers />} />
            <Route path="/page/privacy-data" element={<PagePrivacy />} />
            <Route path="/page/subscription" element={<PageSubscription />} />
            <Route path="/page/notifications" element={<Notifications role="page" />} />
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
      </Suspense>
      </DarkModeProvider>
      </ApprovalJobProvider>
    </BrowserRouter>
  );
}
