import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function usePageAuthGuard(...errors) {
  const navigate = useNavigate();
  useEffect(() => {
    if (errors.some((e) => e?.message === "UNAUTHORIZED")) {
      localStorage.removeItem("page_token");
      localStorage.removeItem("page_username");
      navigate("/page/login", { replace: true });
    }
  }, [errors, navigate]); // eslint-disable-line
}
