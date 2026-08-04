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
import PageDashboard from "./pages/PageDashboard";
import ProductUpload from "./pages/ProductUpload";
import AdminProductUploadReview from "./pages/AdminProductUploadReview";
import ProductsList from "./pages/ProductsList";
import AdminProductsList from "./pages/AdminProductsList";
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
        <Route path="/page/dashboard" element={<PageProtectedRoute><PageDashboard /></PageProtectedRoute>} />
        {/* Product Upload Flow (NEW Aug 2026) */}
        <Route path="/page/uploads" element={<PageProtectedRoute><ProductUpload /></PageProtectedRoute>} />
        <Route path="/page/products" element={<PageProtectedRoute><ProductsList /></PageProtectedRoute>} />
        <Route path="/admin/product-uploads" element={<ProtectedRoute><AdminProductUploadReview /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute><AdminProductsList /></ProtectedRoute>} />
        <Route path="*" element={
          localStorage.getItem("admin_token")
            ? <Navigate to="/dashboard" replace />
            : <Navigate to="/login" replace />
        } />
      </Routes>
    </BrowserRouter>
  );
}
