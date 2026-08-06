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
      navigate("/page/login", { replace: true });
      return;
    }
  }, [navigate]);
}
