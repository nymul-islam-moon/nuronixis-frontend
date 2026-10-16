import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { usePageMe } from "./usePageMe";

export function useAuthGuard(...errors) {
  const navigate = useNavigate();
  useEffect(() => {
    if (errors.some((e) => e?.message === "UNAUTHORIZED")) {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("page_token");
      localStorage.removeItem("page_business_complete");
      navigate("/page/login", { replace: true });
    }
  }, [errors, navigate]); // eslint-disable-line
}

export function usePageAuthGuard() {
  const navigate = useNavigate();
  const { error } = usePageMe();

  useEffect(() => {
    if (!localStorage.getItem("page_token")) {
      navigate("/page/login", { replace: true });
      return;
    }
    if (error?.message === "UNAUTHORIZED") {
      localStorage.removeItem("page_token");
      localStorage.removeItem("page_username");
      localStorage.removeItem("page_business_complete");
      navigate("/page/login", { replace: true });
    }
  }, [error, navigate]);
}
