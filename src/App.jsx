import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { OLD_ROUTES, SHOP_HOME, SHOP_SETUP, SHOP_SIGN_IN, STAFF_HOME, STAFF_SIGN_IN } from "./routes";
import { pageMe, getBusinessProfileStatus } from "./api";
import { ApprovalJobProvider } from "./context/ApprovalJobContext";
import { DarkModeProvider } from "./context/DarkModeContext";
import { logError } from "./logger";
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
const HomePageContent = lazy(() => import("./pages/AdminPanel/HomePageContent"));
const Attributes = lazy(() => import("./pages/AdminPanel/Attributes"));
const AiApi = lazy(() => import("./pages/AdminPanel/AiApi"));
const Notifications = lazy(() => import("./pages/Notifications"));
const SystemMonitor = lazy(() => import("./pages/AdminPanel/SystemMonitor"));
const PageLogin = lazy(() => import("./pages/PagePanel/PageLogin"));
const PageOrders = lazy(() => import("./pages/PagePanel/PageOrders"));
const WaitingCustomers = lazy(() => import("./pages/PagePanel/WaitingCustomers"));
const Messages = lazy(() => import("./pages/PagePanel/Messages"));
const PagePrivacy = lazy(() => import("./pages/PagePanel/PagePrivacy"));
const ShopReview = lazy(() => import("./pages/PagePanel/ShopReview"));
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

const isManager = () => localStorage.getItem("admin_role") === "manager";

/** A /console screen. The address is the same for every staff role; the role from the server decides the view.
 *  `admin` is the super admin's screen, `manager` the manager's; a role without a screen sees "Not available". */
function Staff({ admin = null, manager = null }) {
  if (!localStorage.getItem("admin_token")) return <Navigate to={STAFF_SIGN_IN} replace />;
  const view = isManager() ? manager : admin;
  return view || <NotAvailable />;
}

function NotAvailable() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center dark:bg-slate-950">
      <p className="text-lg font-extrabold text-slate-900 dark:text-white">Not available for your account</p>
      <a href={STAFF_HOME} className="text-sm font-bold text-brand-600 hover:underline dark:text-brand-400">Back to the console</a>
    </div>
  );
}

/** An old address: go to its new one, keeping the :pageId and the query string. */
function Moved({ to }) {
  const { pageId } = useParams();
  const { search } = useLocation();
  const [path, ownQuery] = to.replace(":pageId", pageId || "").split("?");
  const query = [ownQuery, search.replace(/^\?/, "")].filter(Boolean).join("&");
  return <Navigate to={query ? `${path}?${query}` : path} replace />;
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
  if (status === "unauthorized") return <Navigate to={SHOP_SIGN_IN} replace />;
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
          navigate(SHOP_SETUP, { replace: true });
        }
      })
      .catch(() => navigate(SHOP_SETUP, { replace: true }))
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

        {/* ── Staff console: super admin and managers share every address ── */}
        <Route path={STAFF_SIGN_IN} element={<Login />} />
        <Route path={STAFF_HOME} element={<Staff admin={<Dashboard />} manager={<Navigate to="/console/pages" replace />} />} />
        <Route path="/console/pages" element={<Staff admin={<Pages />} manager={<ManagerPages />} />} />
        <Route path="/console/pages/:pageId" element={<Staff admin={<PageDetails />} manager={<ManagerPageDetails />} />} />
        <Route path="/console/plans" element={<Staff admin={<BundlePacks />} manager={<ManagerPackages />} />} />
        <Route path="/console/requests" element={<Staff admin={<ManagerRequests />} manager={<ManagerRequestsList />} />} />
        <Route path="/console/notifications" element={<Staff admin={<Notifications role="admin" />} manager={<Notifications role="manager" />} />} />
        <Route path="/console/profile" element={<Staff admin={<AdminProfile />} manager={<ManagerProfile />} />} />
        <Route path="/console/accounts" element={<Staff admin={<PageAccounts />} />} />
        <Route path="/console/subscriptions" element={<Staff admin={<AdminSubscriptions />} />} />
        <Route path="/console/customers" element={<Navigate to="/console/system?tab=schedulers" replace />} />
        <Route path="/console/deletion-requests" element={<Staff admin={<DeletionRequests />} />} />
        <Route path="/console/team" element={<Staff admin={<Managers />} />} />
        <Route path="/console/search-pipeline" element={<Staff admin={<AdaptivePipeline />} />} />
        <Route path="/console/reviews" element={<Staff admin={<AdminProductUploadReview />} />} />
        <Route path="/console/attributes" element={<Staff admin={<Attributes />} />} />
        <Route path="/console/ai-api" element={<Staff admin={<AiApi />} />} />
        <Route path="/console/products" element={<Staff admin={<AdminProductsList />} />} />
        <Route path="/console/ttfv" element={<Staff admin={<AdminTtfv />} />} />
        <Route path="/console/legal" element={<Staff admin={<AdminLegalPages />} />} />
        <Route path="/console/home-page" element={<Staff admin={<HomePageContent />} />} />
        <Route path="/console/system" element={<Staff admin={<SystemMonitor />} />} />

        {/* ── Shop: the Page owner's panel — token validated once by PageAuthLayout ── */}
        <Route path={SHOP_SIGN_IN} element={<PageLogin />} />
        <Route element={<PageAuthLayout />}>
          {/* Business info setup — open once signed in (no business gate here) */}
          <Route path={SHOP_SETUP} element={<BusinessProfileForm isRequired={true} />} />
          {/* Facebook Page picker after Facebook Login — reachable before business info is filled */}
          <Route path="/shop/connect/facebook" element={<MetaSelectPage />} />
          {/* Every other shop screen also needs the business info */}
          <Route element={<PageBusinessLayout />}>
            <Route path={SHOP_HOME} element={<Dashboard />} />
            <Route path="/shop/products" element={<PageProducts />} />
            <Route path="/shop/products/upload" element={<ProductManagement />} />
            <Route path="/shop/orders" element={<PageOrders />} />
            <Route path="/shop/messages" element={<Messages />} />
            <Route path="/shop/waiting" element={<WaitingCustomers />} />
            <Route path="/shop/notifications" element={<Notifications role="page" />} />
            <Route path="/shop/plan" element={<PageSubscription />} />
            <Route path="/shop/privacy" element={<PagePrivacy />} />
            <Route path="/shop/review" element={<ShopReview />} />
            <Route path="/shop/business" element={<BusinessProfileForm isRequired={false} />} />
          </Route>
        </Route>

        {/* ── Earlier addresses: bookmarks, sent links, saved notifications and the review video keep working ── */}
        {OLD_ROUTES.map(([from, to]) => <Route key={from} path={from} element={<Moved to={to} />} />)}

        <Route path="*" element={
          localStorage.getItem("admin_token")
            ? <Navigate to={STAFF_HOME} replace />
            : localStorage.getItem("page_token")
              ? <Navigate to={SHOP_HOME} replace />
              : <NotFound />
        } />
      </Routes>
      </Suspense>
      </DarkModeProvider>
      </ApprovalJobProvider>
    </BrowserRouter>
  );
}
