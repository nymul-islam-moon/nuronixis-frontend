import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Reusable login hook for admin and page owner authentication
 * @param {Object} config - Login configuration
 * @param {Function} config.loginFn - API function to call for login (email/password or username/password)
 * @param {Function} config.fetchUserFn - API function to fetch user info after login
 * @param {string} config.tokenKey - localStorage key for token (e.g., 'admin_token')
 * @param {string} config.refreshTokenKey - localStorage key for refresh token
 * @param {Object} config.storageKeys - Keys for storing user info {name?, email?, username?}
 * @param {string} config.successRedirect - Route to redirect on successful login
 * @param {Function} config.onPostLogin - Optional function to run after login (e.g., profile check)
 * @returns {Object} Login state and handlers
 */
export function useLogin({
  loginFn,
  fetchUserFn,
  tokenKey,
  refreshTokenKey,
  storageKeys = {},
  successRedirect = "/admin/dashboard",
  onPostLogin = null,
  onUserFetched = null,
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Check if already logged in on mount
  useEffect(() => {
    const token = localStorage.getItem(tokenKey);
    if (token) {
      fetchUserFn()
        .then(() => {
          navigate(successRedirect, { replace: true });
        })
        .catch(() => {
          // Token invalid, clear storage
          localStorage.removeItem(tokenKey);
          if (refreshTokenKey) localStorage.removeItem(refreshTokenKey);
          Object.values(storageKeys).forEach((key) => {
            if (key) localStorage.removeItem(key);
          });
        });
    }
  }, [navigate, tokenKey, refreshTokenKey, storageKeys, successRedirect, fetchUserFn]);

  async function handleSubmit(credentials) {
    if (!credentials || Object.values(credentials).some((v) => !v)) {
      setError("Please fill in all fields.");
      return false;
    }

    setLoading(true);
    setError("");

    try {
      // 1. Login and get tokens
      const tokens = await loginFn(credentials);
      localStorage.setItem(tokenKey, tokens.access_token);
      if (refreshTokenKey && tokens.refresh_token) {
        localStorage.setItem(refreshTokenKey, tokens.refresh_token);
      }

      // 2. Fetch user info
      let user = null;
      try {
        user = await fetchUserFn();
        if (user) {
          if (storageKeys.name && user.full_name) {
            localStorage.setItem(storageKeys.name, user.full_name);
          }
          if (storageKeys.email && user.email) {
            localStorage.setItem(storageKeys.email, user.email);
          }
          if (storageKeys.username && user.page_username) {
            localStorage.setItem(storageKeys.username, user.page_username);
          }
          if (storageKeys.pageName && user.page_name) {
            localStorage.setItem(storageKeys.pageName, user.page_name);
          }
        }
        if (onUserFetched) {
          onUserFetched(user);
        }
      } catch (userErr) {
        // User info fetch failed but token is valid - log and continue
        console.warn("Failed to fetch user info after login:", userErr);
      }

      // 3. Run optional post-login check (e.g., profile completeness)
      if (onPostLogin) {
        await onPostLogin();
      } else {
        setLoading(false);
        navigate(successRedirect, { replace: true });
      }

      return true;
    } catch (err) {
      const errorMsg = err?.message || "Login failed. Please try again.";
      setError(errorMsg);
      setLoading(false);
      return false;
    }
  }

  function clearError() {
    setError("");
  }

  return {
    loading,
    error,
    handleSubmit,
    clearError,
  };
}
