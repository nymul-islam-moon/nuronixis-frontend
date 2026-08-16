import { useState } from "react";
import { Link } from "react-router-dom";
import { pageForgotPassword } from "../api";
import { useDarkMode } from "../context/DarkModeContext";

export default function PageForgotPassword() {
  const { dark, toggle: toggleDark } = useDarkMode();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim()) { setError("Please enter your page username."); return; }
    setError("");
    setLoading(true);
    try {
      await pageForgotPassword(username.trim());
      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">Forgot password</h1>
            <button onClick={toggleDark} className="text-xs text-gray-500 hover:underline">
              {dark ? "Light" : "Dark"}
            </button>
          </div>

          {submitted ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-800 dark:bg-green-500/10 dark:text-green-300">
              If that account exists, a reset link has been generated. Contact
              your admin to receive the link, then open it and set a new password.
              <div className="mt-4">
                <Link to="/login" className="text-brand-600 hover:underline">
                  ← Back to login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Enter your page username. A one-hour reset link will be generated.
              </p>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Page username
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                  placeholder="your_page_username"
                />
              </div>
              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {loading ? "Sending…" : "Send reset link"}
              </button>
              <p className="text-center text-xs text-gray-500 dark:text-gray-400">
                <Link to="/login" className="hover:underline">← Back to login</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
