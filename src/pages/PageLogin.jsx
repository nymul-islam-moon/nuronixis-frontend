import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { pageLogin, pageMe, getBusinessProfileStatus } from "../api";
import { useDarkMode } from "../context/DarkModeContext";

const APP_NAME = import.meta.env.VITE_APP_NAME || "CueBee";

export default function PageLogin() {
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useDarkMode();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pageName, setPageName] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("page_token");
    if (token) {
      // Verify token is actually valid by calling pageMe
      pageMe()
        .then(() => {
          // Token is valid, redirect to dashboard
          navigate("/page/dashboard", { replace: true });
        })
        .catch(() => {
          // Token is invalid, clear it and stay on login
          localStorage.removeItem("page_token");
          localStorage.removeItem("page_username");
          localStorage.removeItem("page_name");
        });
    }
  }, [navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username || !password) { setError("Please enter your page username and password."); return; }
    setError("");
    setLoading(true);
    try {
      const tokens = await pageLogin(username, password);
      localStorage.setItem("page_token", tokens.access_token);
      if (tokens.refresh_token) localStorage.setItem("page_refresh_token", tokens.refresh_token);
      try {
        const me = await pageMe();
        if (me?.page_username) localStorage.setItem("page_username", me.page_username);
        if (me?.page_name) {
          localStorage.setItem("page_name", me.page_name);
          setPageName(me.page_name);
        }
      } catch { /* ignore — token is valid, name is nice-to-have */ }

      // Check if business profile is complete
      try {
        const profileStatus = await getBusinessProfileStatus();
        if (!profileStatus?.is_complete) {
          // Redirect to profile form if incomplete
          setTimeout(() => navigate("/page/business-info", { replace: true }), 300);
        } else {
          // Redirect to dashboard if profile is complete
          setTimeout(() => navigate("/page/dashboard", { replace: true }), 300);
        }
      } catch {
        // If profile check fails, still allow dashboard access
        setTimeout(() => navigate("/page/dashboard", { replace: true }), 300);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-white dark:bg-gray-900">
      {/* Dark mode toggle in corner */}
      <button
        type="button"
        onClick={toggleDark}
        className="absolute top-4 right-4 h-9 w-9 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 flex items-center justify-center"
        aria-label="Toggle dark mode"
      >
        {dark ? "☀" : "☾"}
      </button>

      <div className="flex flex-col justify-center min-h-screen px-6">
        <div className="w-full max-w-md mx-auto">
          {/* Brand */}
          <div className="flex flex-col items-center mb-8">
            <img
              src="/cuebee-logo.png"
              className="w-20 h-20 rounded-full object-cover ring-4 ring-brand-500/20"
              style={{ boxShadow: "0 8px 32px rgba(70,95,255,0.45)" }}
              alt={APP_NAME}
            />
            <h2 className="mt-4 text-xl font-bold text-gray-800 dark:text-white/90 tracking-tight">
              {pageName || `${APP_NAME} — Page Owner`}
            </h2>
            <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
              {pageName ? "✅ Logged in successfully" : "Sign in to manage your bot balance"}
            </p>
          </div>

          <div className="mb-7 text-center">
            <h1 className="mb-2 text-2xl font-semibold text-gray-800 dark:text-white/90">Welcome back</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Enter the credentials your admin created for this page.</p>
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Page Username<span className="text-red-500 ml-0.5">*</span></label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="e.g. mypage.acme"
                className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Password<span className="text-red-500 ml-0.5">*</span></label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 pr-10 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-3 flex items-center text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  {showPassword ? "hide" : "show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors"
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>

            <p className="text-center text-xs text-gray-500 dark:text-gray-400">
              Forgot password? Contact your admin for a reset.
            </p>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
            Are you the platform admin? <a href="/login" className="text-brand-500 hover:underline">Admin login</a>
          </p>
        </div>
      </div>
    </div>
  );
}
