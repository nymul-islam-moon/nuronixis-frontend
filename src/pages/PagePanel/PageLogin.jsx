import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { pageLogin, pageMe, getBusinessProfileStatus } from "../../api";
import { useDarkMode } from "../../context/DarkModeContext";
import { useLogin } from "../../hooks/useLogin";
import { PasswordToggle } from "../../components/PasswordToggle";
import BrandLogo from "../../components/BrandLogo";
import Turnstile, { TURNSTILE_SITE_KEY } from "../../components/Turnstile";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

export default function PageLogin() {
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useDarkMode();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pageName, setPageName] = useState("");

  const handleProfileCheck = async () => {
    try {
      const profileStatus = await getBusinessProfileStatus();
      if (!profileStatus?.is_complete) {
        setTimeout(
          () => navigate("/page/business-info", { replace: true }),
          300
        );
      } else {
        setTimeout(() => navigate("/page/dashboard", { replace: true }), 300);
      }
    } catch {
      setTimeout(() => navigate("/page/dashboard", { replace: true }), 300);
    }
  };

  // N68: Cloudflare Turnstile token (single use — reset after every attempt)
  const [humanToken, setHumanToken] = useState(null);
  const humanCheck = useRef(null);
  const needsHuman = Boolean(TURNSTILE_SITE_KEY) && !humanToken;

  const { loading, error, handleSubmit: performLogin } = useLogin({
    loginFn: (creds) => pageLogin(creds.username, creds.password, humanToken),
    fetchUserFn: pageMe,
    tokenKey: "page_token",
    refreshTokenKey: "page_refresh_token",
    storageKeys: { username: "page_username", pageName: "page_name" },
    successRedirect: "/page/dashboard",
    onUserFetched: (user) => {
      if (user?.page_name) {
        setPageName(user.page_name);
      }
    },
    onPostLogin: handleProfileCheck,
  });

  async function handleSubmit(e) {
    e.preventDefault();
    const success = await performLogin({ username, password });
    humanCheck.current?.reset();
    if (success) {
      setUsername("");
      setPassword("");
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 font-sans selection:bg-brand-500 selection:text-white">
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
              <BrandLogo className="relative w-24 h-20 text-[#4a5ff5] dark:text-[#9aa8ff] drop-shadow-xl" />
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
              <input autoComplete="off"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
                placeholder="e.g. mypage.acme"
                className="w-full h-11 px-4 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input autoComplete="off"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="off"
                  placeholder="••••••••••••"
                  className="w-full h-11 pl-4 pr-12 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
                />
                <PasswordToggle
                  showPassword={showPassword}
                  onToggle={() => setShowPassword((s) => !s)}
                  useIcons={false}
                />
              </div>
            </div>

            <Turnstile ref={humanCheck} onToken={setHumanToken} />
            <button
              type="submit"
              disabled={loading || needsHuman}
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

          {/* A visitor must never be stuck here: way back to the site and the public pages. */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 text-center">
            <Link to="/" className="inline-flex min-h-[2.75rem] items-center rounded-xl px-4 text-sm font-bold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10">
              ← Back to home
            </Link>
            <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              <Link to="/privacy-policy" className="py-1.5 hover:underline">Privacy Policy</Link>
              <Link to="/terms-of-service" className="py-1.5 hover:underline">Terms of Service</Link>
              <Link to="/data-deletion" className="py-1.5 hover:underline">Data Deletion</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}