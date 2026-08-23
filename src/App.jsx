import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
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
import AdaptivePipeline from "./pages/AdminPanel/AdaptivePipeline";
import AdminProductUploadReview from "./pages/AdminPanel/AdminProductUploadReview";
import AdminProductsList from "./pages/AdminPanel/AdminProductsList";
import AdminProfile from "./pages/AdminPanel/AdminProfile";
import AdminActivityLog from "./pages/AdminPanel/AdminActivityLog";
import AdminLlmStats from "./pages/AdminPanel/AdminLlmStats";
import AdminTtfv from "./pages/AdminPanel/AdminTtfv";
import PageLogin from "./pages/PagePanel/PageLogin";
import PagePendingOrders from "./pages/PagePanel/PagePendingOrders";
import PageSubscription from "./pages/PagePanel/PageSubscription";
import BusinessProfileForm from "./pages/PagePanel/BusinessProfileForm";
import ProductManagement from "./pages/PagePanel/ProductManagement";
import PageProducts from "./pages/PagePanel/PageProducts";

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
        <Route path="/admin/pages/:pageId" element={<ProtectedRoute><PageDetails /></ProtectedRoute>} />
        <Route path="/admin/pages/:pageId/conversations" element={<ProtectedRoute><ConversationLogs /></ProtectedRoute>} />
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
