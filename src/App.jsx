import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ApprovalJobProvider } from "./context/ApprovalJobContext";
import { logError } from "./logger";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Pages from "./pages/Pages";
import BundlePacks from "./pages/BundlePacks";
import PageAccounts from "./pages/PageAccounts";
import AdminSubscriptions from "./pages/AdminSubscriptions";
import AdaptivePipeline from "./pages/AdaptivePipeline";
import PageLogin from "./pages/PageLogin";
import AdminProductUploadReview from "./pages/AdminProductUploadReview";
import AdminProductsList from "./pages/AdminProductsList";
import AdminProfile from "./pages/AdminProfile";
import AdminActivityLog from "./pages/AdminActivityLog";
import AdminLlmStats from "./pages/AdminLlmStats";
import AdminTtfv from "./pages/AdminTtfv";
import PagePendingOrders from "./pages/PagePendingOrders";
import PageSubscription from "./pages/PageSubscription";
import BusinessProfileForm from "./pages/BusinessProfileForm";
import ProductManagement from "./pages/ProductManagement";
import PageProducts from "./pages/PageProducts";
import Placeholder from "./pages/Placeholder";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("admin_token");
  return token ? children : <Navigate to="/auth/admin-secure-panel" replace />;
}

function PageProtectedRoute({ children }) {
  const token = localStorage.getItem("page_token");
  return token ? children : <Navigate to="/login" replace />;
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
        <Route path="/admin/packages" element={<ProtectedRoute><BundlePacks /></ProtectedRoute>} />
        <Route path="/admin/page-accounts" element={<ProtectedRoute><PageAccounts /></ProtectedRoute>} />
        <Route path="/admin/subscriptions" element={<ProtectedRoute><AdminSubscriptions /></ProtectedRoute>} />
        <Route path="/admin/adaptive-pipeline" element={<ProtectedRoute><AdaptivePipeline /></ProtectedRoute>} />
        <Route path="/admin/product-uploads" element={<ProtectedRoute><AdminProductUploadReview /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute><AdminProductsList /></ProtectedRoute>} />
        <Route path="/admin/profile" element={<ProtectedRoute><AdminProfile /></ProtectedRoute>} />
        <Route path="/admin/activity-log" element={<ProtectedRoute><AdminActivityLog /></ProtectedRoute>} />
        <Route path="/admin/llm-stats" element={<ProtectedRoute><AdminLlmStats /></ProtectedRoute>} />
        <Route path="/admin/ttfv" element={<ProtectedRoute><AdminTtfv /></ProtectedRoute>} />
        <Route path="/page/pending-orders" element={<PageProtectedRoute><PagePendingOrders /></PageProtectedRoute>} />
        <Route path="/page/subscription" element={<PageProtectedRoute><PageSubscription /></PageProtectedRoute>} />
        <Route path="/page/dashboard" element={<PageProtectedRoute><Dashboard /></PageProtectedRoute>} />
        <Route path="/page/business-info" element={<PageProtectedRoute><BusinessProfileForm isRequired={true} /></PageProtectedRoute>} />
        <Route path="/page/business-info/edit" element={<PageProtectedRoute><BusinessProfileForm isRequired={false} /></PageProtectedRoute>} />
        <Route path="/page/products" element={<PageProtectedRoute><PageProducts /></PageProtectedRoute>} />
        <Route path="/page/upload" element={<PageProtectedRoute><ProductManagement /></PageProtectedRoute>} />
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
