import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function useAuthGuard(...errors) {
  const navigate = useNavigate();
  useEffect(() => {
    if (errors.some((e) => e?.message === "UNAUTHORIZED")) {
      localStorage.removeItem("admin_token");
      navigate("/login", { replace: true });
    }
  }, [errors, navigate]); // eslint-disable-line
}
