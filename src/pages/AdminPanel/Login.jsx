import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { adminLogin, fetchAdminMe } from "../../api";
import { useDarkMode } from "../../context/DarkModeContext";

const APP_NAME = import.meta.env.VITE_APP_NAME || "CueBee";

export default function Login() {
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useDarkMode();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (token) {
      // Verify token is actually valid by calling fetchAdminMe
      fetchAdminMe()
        .then(() => {
          // Token is valid, redirect to dashboard
          navigate("/admin/dashboard", { replace: true });
        })
        .catch(() => {
          // Token is invalid, clear it and stay on login
          localStorage.removeItem("admin_token");
          localStorage.removeItem("admin_name");
          localStorage.removeItem("admin_email");
        });
    }
  }, [navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const tokens = await adminLogin(email, password);
      localStorage.setItem("admin_token", tokens.access_token);
      if (tokens.refresh_token)
        localStorage.setItem("admin_refresh_token", tokens.refresh_token);
      const me = await fetchAdminMe();
      if (me) {
        localStorage.setItem("admin_name", me.full_name || "");
        localStorage.setItem("admin_email", me.email || "");
      }
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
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
                <img
                  src="/cuebee-logo.png"
                  className="relative w-20 h-20 rounded-2xl object-cover ring-2 ring-white/20 shadow-xl"
                  alt={APP_NAME}
                />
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
                <input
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
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="off"
                    className="w-full h-11 pl-4 pr-11 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-bold text-rose-700 dark:text-rose-300 animate-in fade-in">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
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
              <img
                src="/cuebee-logo.png"
                className="relative w-24 h-24 rounded-3xl object-cover ring-2 ring-white/20 shadow-2xl mx-auto"
                alt={APP_NAME}
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-3xl font-black tracking-tight text-white">{APP_NAME}</h3>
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