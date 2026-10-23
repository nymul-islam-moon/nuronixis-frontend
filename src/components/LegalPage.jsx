import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchLegalPage } from "../api";
import { sanitizeLegalHtml } from "../utils/legalHtml";
import ThemeToggle from "./ThemeToggle";
import BrandLogo from "./BrandLogo";
import CompanyBlock from "./CompanyBlock";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

export const LEGAL_PROSE =
  "prose prose-slate dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4 prose-p:leading-relaxed prose-a:text-brand-600 dark:prose-a:text-brand-400";

/** Public Privacy Policy / Terms page. The text comes from the server: the admin's own
 *  text, or the built-in text that carries the company details. Nothing is hard-coded here. */
export default function LegalPage({ doc, title }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["legal_page", doc],
    queryFn: () => fetchLegalPage(doc),
    staleTime: 5 * 60 * 1000,
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo className="w-10 h-10 rounded-full shadow-sm" />
            <span className="text-lg font-bold text-gray-900 dark:text-white">{APP_NAME}</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/" className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h1>
          {data?.effective_date && (
            <p className="mt-4 text-base text-gray-500 dark:text-gray-400">Effective from {data.effective_date}</p>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-4 rounded bg-gray-200 dark:bg-gray-800 animate-pulse" style={{ width: `${90 - i * 8}%` }} />
            ))}
          </div>
        ) : isError ? (
          <p className="text-base text-gray-600 dark:text-gray-300">This page couldn't be loaded right now. Please try again in a moment.</p>
        ) : !data ? (
          <p className="text-base text-gray-600 dark:text-gray-300">This page hasn't been published yet.</p>
        ) : (
          <article className={LEGAL_PROSE} dangerouslySetInnerHTML={{ __html: sanitizeLegalHtml(data.html) }} />
        )}
      </main>

      <footer className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-8 h-8 rounded-full shadow-sm" />
            <span className="text-sm text-gray-500 dark:text-gray-400">© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</span>
          </div>
          <CompanyBlock className="text-xs" align="end" />
          <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
            <Link to="/privacy-policy" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">Privacy Policy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms-of-service" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">Terms of Service</Link>
            <span aria-hidden="true">·</span>
            <Link to="/data-deletion" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">Data Deletion</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
