import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { pageLogin, pageMe, getBusinessProfileStatus } from "../../api";
import { useDarkMode } from "../../context/DarkModeContext";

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
    if (!username || !password) {
      setError("Please enter your page username and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const tokens = await pageLogin(username, password);
      localStorage.setItem("page_token", tokens.access_token);
      if (tokens.refresh_token)
        localStorage.setItem("page_refresh_token", tokens.refresh_token);
      try {
        const me = await pageMe();
        if (me?.page_username)
          localStorage.setItem("page_username", me.page_username);
        if (me?.page_name) {
          localStorage.setItem("page_name", me.page_name);
          setPageName(me.page_name);
        }
      } catch {
        /* ignore — token is valid, name is nice-to-have */
      }

      // Check if business profile is complete
      try {
        const profileStatus = await getBusinessProfileStatus();
        if (!profileStatus?.is_complete) {
          // Redirect to profile form if incomplete
          setTimeout(
            () => navigate("/page/business-info", { replace: true }),
            300
          );
        } else {
          // Redirect to dashboard if profile is complete
          setTimeout(
            () => navigate("/page/dashboard", { replace: true }),
            300
          );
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
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 font-sans selection:bg-brand-500 selection:text-white">
      {/* Background ambient radial gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 dark:bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Floating Dark Mode Toggle */}
      <button
        type="button"
        onClick={toggleDark}
        className="fixed top-6 right-6 w-11 h-11 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 shadow-md backdrop-blur-md flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-50"
        aria-label="Toggle dark mode"
      >
        {dark ? (
          <span className="text-amber-400 text-base">☀</span>
        ) : (
          <span className="text-slate-700 text-base">☾</span>
        )}
      </button>

      <div className="relative z-10 w-full max-w-md">
        {/* Main Card */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 shadow-xl backdrop-blur-xl p-6 sm:p-8 space-y-6">
          
          {/* Brand & Header Section */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-brand-500 to-indigo-600 opacity-40 blur-lg" />
              <img
                src="/cuebee-logo.png"
                className="relative w-20 h-20 rounded-2xl object-cover ring-2 ring-white/20 shadow-xl"
                alt={APP_NAME}
              />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {pageName || `${APP_NAME} — Page Portal`}
              </h2>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                {pageName ? (
                  <span className="text-emerald-500 font-bold flex items-center justify-center gap-1">
                    ✓ Verified & Logged In
                  </span>
                ) : (
                  "Sign in to manage your page automation & balance"
                )}
              </p>
            </div>
          </div>

          <div className="text-center">
            <h1 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
              Welcome back
            </h1>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Enter the credentials provided by your system admin.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-bold text-rose-700 dark:text-rose-300 animate-in fade-in">
              {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Page Username <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="e.g. mypage.acme"
                className="w-full h-11 px-4 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  className="w-full h-11 pl-4 pr-12 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors uppercase tracking-wider"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 mt-2 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg
                    className="w-4 h-4 animate-spin text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    />
                  </svg>
                  Signing in…
                </>
              ) : (
                "Sign In to Page Dashboard"
              )}
            </button>

            <p className="text-center text-[11px] font-semibold text-slate-400 dark:text-slate-500 pt-1">
              Forgot password? Contact your administrator for a reset.
            </p>
          </form>
        </div>

        {/* Footer Navigation Link */}
        <p className="mt-6 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          Are you the platform administrator?{" "}
          <Link
            to="/login"
            className="text-brand-600 dark:text-brand-400 font-bold hover:underline"
          >
            Admin Login
          </Link>
        </p>
      </div>
    </div>
  );
}