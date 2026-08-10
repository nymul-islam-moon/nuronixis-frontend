import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function useAuthGuard(...errors) {
  const navigate = useNavigate();
  useEffect(() => {
    if (errors.some((e) => e?.message === "UNAUTHORIZED")) {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("page_token");
      navigate("/login", { replace: true });
    }
  }, [errors, navigate]); // eslint-disable-line
}

/**
 * Page owner auth guard - handles deleted pages, token expiry, etc.
 * Automatically logs out if page is deleted or token is invalid
 */
export function usePageAuthGuard() {
  const navigate = useNavigate();

  useEffect(() => {
    const pageToken = localStorage.getItem("page_token");
    if (!pageToken) {
      navigate("/login", { replace: true });
      return;
    }

    // Validate page still exists by checking if /me endpoint works
    const validatePage = async () => {
      try {
        const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
        const res = await fetch(`${BASE}/api/page/me`, {
          headers: { Authorization: `Bearer ${pageToken}` }
        });

        // If page is deleted or token invalid, redirect to login
        if (!res.ok) {
          localStorage.removeItem("page_token");
          localStorage.removeItem("page_username");
          navigate("/login", { replace: true });
        }
      } catch (err) {
        console.error("Page validation error:", err);
        localStorage.removeItem("page_token");
        localStorage.removeItem("page_username");
        navigate("/login", { replace: true });
      }
    };

    validatePage();
  }, [navigate]);
}
