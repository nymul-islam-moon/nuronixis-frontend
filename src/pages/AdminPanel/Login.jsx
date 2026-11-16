import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminLogin, checkActiveAiKey, fetchAdminMe, managerMe } from "../../api";
import { queryClient } from "../../lib/queryClient";
import { useDarkMode } from "../../context/DarkModeContext";
import { useLogin } from "../../hooks/useLogin";
import { PasswordToggle } from "../../components/PasswordToggle";
import BrandLogo from "../../components/BrandLogo";
import Turnstile, { TURNSTILE_SITE_KEY } from "../../components/Turnstile";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

export default function Login() {
  const { dark, toggle: toggleDark } = useDarkMode();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // N68: Cloudflare Turnstile token (single use — reset after every attempt)
  const [humanToken, setHumanToken] = useState(null);
  const humanCheck = useRef(null);
  const needsHuman = Boolean(TURNSTILE_SITE_KEY) && !humanToken;

  const { loading, error, handleSubmit: performLogin } = useLogin({
    loginFn: async (creds) => {
      const tokens = await adminLogin(creds.email, creds.password, humanToken);
      localStorage.setItem("admin_role", tokens.role || "super_admin");   // picks the admin or the manager screens
      return tokens;
    },
    fetchUserFn: fetchAdminMe,
    tokenKey: "admin_token",
    refreshTokenKey: "admin_refresh_token",
    storageKeys: { name: "admin_name", email: "admin_email" },
    successRedirect: localStorage.getItem("admin_role") === "manager" ? "/manager/pages" : "/admin/dashboard",
    onPostLogin: async () => {
      if (localStorage.getItem("admin_role") !== "manager") {
        // The super admin just logged in: check the active AI key now, in the background (login is never
        // delayed), and refresh the dashboard banner and the sidebar dot when the answer arrives.
        checkActiveAiKey().then(() => queryClient.invalidateQueries({ queryKey: ["ai-api-health"] })).catch(() => {});
      }
      if (localStorage.getItem("admin_role") === "manager") {
        try {   // the menu and the header show the manager's own name
          const me = await managerMe();
          localStorage.setItem("admin_name", me.full_name || "");
          localStorage.setItem("admin_email", me.email || "");
        } catch { /* the name just falls back to the default */ }
      }
      navigate(localStorage.getItem("admin_role") === "manager" ? "/manager/pages" : "/admin/dashboard", { replace: true });
    },
  });

  async function handleSubmit(e) {
    e.preventDefault();
    const success = await performLogin({ email, password });
    humanCheck.current?.reset();
    if (success) {
      setEmail("");
      setPassword("");
    }
  }

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-brand-500 selection:text-white">
      <div className="relative flex flex-col justify-center min-h-screen w-full lg:flex-row">
        
        {/* ── Left: Form Panel ── */}
        <div className="flex flex-col flex-1 w-full lg:w-1/2 justify-center py-12 px-6 sm:px-12 z-10">
          <div className="w-full max-w-md mx-auto space-y-8">
            
            {/* Brand Header */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="relative">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-brand-500 to-indigo-600 opacity-40 blur-lg" />
                <BrandLogo className="relative w-24 h-20 text-[#4a5ff5] dark:text-[#9aa8ff] drop-shadow-xl" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {APP_NAME}
                </h1>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">
                  Messenger Commerce Automation
                </p>
              </div>
            </div>

            {/* Title */}
            <div className="text-center space-y-1">
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                Welcome back
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Enter your administrative credentials to sign in
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input autoComplete="off"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="off"
                  className="w-full h-11 px-4 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer select-none">
                    Forgot password?
                  </span>
                </div>
                <div className="relative">
                  <input autoComplete="off"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="off"
                    className="w-full h-11 pl-4 pr-11 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
                  />
                  <PasswordToggle
                    showPassword={showPassword}
                    onToggle={() => setShowPassword((v) => !v)}
                    useIcons={true}
                  />
                </div>
                <a href="/meta-review" className="inline-block pt-1 text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline">
                  Meta App Review? Read the review guide
                </a>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-bold text-rose-700 dark:text-rose-300 animate-in fade-in">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <Turnstile ref={humanCheck} onToken={setHumanToken} />
              <button
                type="submit"
                disabled={loading || needsHuman}
                className="w-full py-3 px-4 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Signing in…
                  </>
                ) : (
                  "Sign In to Dashboard"
                )}
              </button>
            </form>
          </div>
        </div>

        {/* ── Right: Branded Graphic Panel ── */}
        <div className="relative hidden lg:flex flex-col items-center justify-center w-1/2 bg-slate-900 p-12 text-white overflow-hidden">
          {/* Ambient Glowing Blobs */}
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
          
          {/* Dot Grid Background Texture */}
          <div
            className="absolute inset-0 opacity-[0.15]"
            style={{
              backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />

          <div className="relative z-10 max-w-sm text-center space-y-8">
            {/* Logo Badge */}
            <div className="inline-block relative">
              <div className="absolute -inset-2 rounded-3xl bg-brand-500/30 blur-xl" />
              <BrandLogo className="relative w-28 h-24 mx-auto text-[#4a5ff5] dark:text-[#9aa8ff] drop-shadow-2xl" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white">{APP_NAME}</h3>
              <p className="text-xs font-semibold text-slate-400 leading-relaxed">
                Automate your Messenger storefront with intelligent ordering, 24-hour Meta window tracking, and real-time commerce sync.
              </p>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-3 gap-2 py-4 border-y border-slate-800">
              <div className="text-center">
                <p className="text-lg font-black text-white">100%</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase">Automated</p>
              </div>
              <div className="text-center border-x border-slate-800">
                <p className="text-lg font-black text-white">AI+</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase">Powered</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-black text-white">24/7</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase">Sync Uptime</p>
              </div>
            </div>

            {/* Feature Pills */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { emoji: "⚡", label: "Auto Orders" },
                { emoji: "🤖", label: "AI Powered" },
                { emoji: "📊", label: "Analytics" },
              ].map((f) => (
                <div
                  key={f.label}
                  className="p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center space-y-1"
                >
                  <div className="text-base">{f.emoji}</div>
                  <p className="text-[10px] font-extrabold text-slate-300">{f.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Dark Mode Toggle */}
        <div className="fixed z-50 bottom-6 right-6">
          <button
            onClick={toggleDark}
            className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
            aria-label="Toggle dark mode"
          >
            {dark ? (
              <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" clipRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 100 2h1z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-slate-700" fill="currentColor" viewBox="0 0 20 20">
                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
              </svg>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}