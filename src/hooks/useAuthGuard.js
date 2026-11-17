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
      navigate("/shop/sign-in", { replace: true });
    }
  }, [errors, navigate]); // eslint-disable-line
}

export function usePageAuthGuard() {
  const navigate = useNavigate();
  const { error } = usePageMe();

  useEffect(() => {
    if (!localStorage.getItem("page_token")) {
      navigate("/shop/sign-in", { replace: true });
      return;
    }
    if (error?.message === "UNAUTHORIZED") {
      localStorage.removeItem("page_token");
      localStorage.removeItem("page_username");
      localStorage.removeItem("page_business_complete");
      navigate("/shop/sign-in", { replace: true });
    }
  }, [error, navigate]);
}
