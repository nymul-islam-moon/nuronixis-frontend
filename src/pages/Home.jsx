import { Link } from "react-router-dom";

const APP_NAME = import.meta.env.VITE_APP_NAME || "CueBee";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <img src="/cuebee-logo.png" className="w-16 h-16 rounded-full object-cover mb-6 shadow-lg" alt={APP_NAME} />
      <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">{APP_NAME}</h1>
      <p className="mt-3 text-base text-gray-500 dark:text-gray-400">Messenger Commerce Automation Platform</p>
      <Link
        to="/login"
        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 transition-colors shadow-lg shadow-brand-500/25"
      >
        Admin Login
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </Link>

      <footer className="mt-16 flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
        <Link to="/privacy-policy" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
          Privacy Policy
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/terms-of-service" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
          Terms of Service
        </Link>
      </footer>
    </div>
  );
}
