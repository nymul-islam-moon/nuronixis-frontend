import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { pageMe } from "../api";

/**
 * Page Owner Auth Hook
 *
 * Validates that:
 * 1. Page token exists in localStorage
 * 2. Page still exists (backend check)
 * 3. Token is still valid
 *
 * Automatically logs out and redirects to login if:
 * - Token missing or invalid
 * - Page was deleted by admin
 * - Token expired
 */
export function usePageOwnerAuth() {
  const navigate = useNavigate();

  useEffect(() => {
    const validateAuth = async () => {
      const pageToken = localStorage.getItem("page_token");

      // No token = redirect to login
      if (!pageToken) {
        navigate("/shop/sign-in", { replace: true });
        return;
      }

      // Verify token is still valid and page exists
      try {
        await pageMe();
        // ✅ Token valid and page exists, continue
      } catch (err) {
        if (err.message === "UNAUTHORIZED") {
          // 🔴 Page deleted, token invalid, or expired
          // Auto-logout
          localStorage.removeItem("page_token");
          localStorage.removeItem("page_username");
          localStorage.removeItem("page_business_complete");
          navigate("/shop/sign-in", { replace: true });
        }
      }
    };

    validateAuth();
  }, [navigate]);
}

/**
 * Helper to clear page owner session
 * Used during logout or when account is deleted
 */
export function clearPageSession() {
  localStorage.removeItem("page_token");
  localStorage.removeItem("page_username");
  localStorage.removeItem("page_business_complete");
}
