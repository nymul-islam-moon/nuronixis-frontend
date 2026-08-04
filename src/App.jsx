import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Pages from "./pages/Pages";
import ServerAccessTiers from "./pages/ServerAccessTiers";
import ProductPacks from "./pages/ProductPacks";
import MessagePacks from "./pages/MessagePacks";
import PageAccounts from "./pages/PageAccounts";
import AdaptivePipeline from "./pages/AdaptivePipeline";
import PageLogin from "./pages/PageLogin";
import AdminProductUploadReview from "./pages/AdminProductUploadReview";
import AdminProductsList from "./pages/AdminProductsList";
import BusinessProfileForm from "./pages/BusinessProfileForm";
import ProductManagement from "./pages/ProductManagement";
import Placeholder from "./pages/Placeholder";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("admin_token");
  return token ? children : <Navigate to="/login" replace />;
}

function PageProtectedRoute({ children }) {
  const token = localStorage.getItem("page_token");
  return token ? children : <Navigate to="/page/login" replace />;
}

function Protected({ title }) {
  return <ProtectedRoute><Placeholder title={title} /></ProtectedRoute>;
}

export default function App() {
  // Validate and clear stale/invalid tokens on app start
  useEffect(() => {
    async function validateTokens() {
      const adminToken = localStorage.getItem("admin_token");
      const pageToken = localStorage.getItem("page_token");

      // If both tokens exist, something is wrong - clear page token
      if (adminToken && pageToken) {
        localStorage.removeItem("page_token");
        localStorage.removeItem("page_username");
        localStorage.removeItem("page_name");
      }

      // Validate admin token if it exists
      if (adminToken && !pageToken) {
        try {
          const res = await fetch("http://localhost:8000/admin/me", {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
          if (!res.ok) {
            localStorage.removeItem("admin_token");
            localStorage.removeItem("admin_name");
            localStorage.removeItem("admin_email");
          }
        } catch {
          localStorage.removeItem("admin_token");
          localStorage.removeItem("admin_name");
          localStorage.removeItem("admin_email");
        }
      }

      // Validate page token if it exists
      if (pageToken && !adminToken) {
        try {
          const res = await fetch("http://localhost:8000/page/me", {
            headers: { Authorization: `Bearer ${pageToken}` }
          });
          if (!res.ok) {
            localStorage.removeItem("page_token");
            localStorage.removeItem("page_username");
            localStorage.removeItem("page_name");
          }
        } catch {
          localStorage.removeItem("page_token");
          localStorage.removeItem("page_username");
          localStorage.removeItem("page_name");
        }
      }
    }

    validateTokens();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/pages" element={<ProtectedRoute><Pages /></ProtectedRoute>} />
        <Route path="/server-access-tiers" element={<ProtectedRoute><ServerAccessTiers /></ProtectedRoute>} />
        <Route path="/product-packs" element={<ProtectedRoute><ProductPacks /></ProtectedRoute>} />
        <Route path="/message-packs" element={<ProtectedRoute><MessagePacks /></ProtectedRoute>} />
        <Route path="/page-accounts" element={<ProtectedRoute><PageAccounts /></ProtectedRoute>} />
        <Route path="/adaptive-pipeline" element={<ProtectedRoute><AdaptivePipeline /></ProtectedRoute>} />
        <Route path="/page/login" element={<PageLogin />} />
        <Route path="/page/dashboard" element={<PageProtectedRoute><Dashboard /></PageProtectedRoute>} />
        <Route path="/page/business-info" element={<PageProtectedRoute><BusinessProfileForm isRequired={true} /></PageProtectedRoute>} />
        <Route path="/page/products" element={<PageProtectedRoute><ProductManagement /></PageProtectedRoute>} />
        <Route path="/admin/product-uploads" element={<ProtectedRoute><AdminProductUploadReview /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute><AdminProductsList /></ProtectedRoute>} />
        <Route path="*" element={
          localStorage.getItem("admin_token")
            ? <Navigate to="/dashboard" replace />
            : localStorage.getItem("page_token")
              ? <Navigate to="/page/dashboard" replace />
              : <Navigate to="/login" replace />
        } />
      </Routes>
    </BrowserRouter>
  );
}
