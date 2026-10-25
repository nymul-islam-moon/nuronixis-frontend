import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicPlans } from "../api";
import ThemeToggle from "./ThemeToggle";
import BrandLogo from "./BrandLogo";
import HomeFooter from "./HomeFooter";
import MobileTabs from "./MobileTabs";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

// The footer's "Product" links point back to the home page sections.
const HOME_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#why", label: `Why ${APP_NAME}` },
  { href: "/#contact", label: "Contact" },
];

/** Page frame for the public text pages (Privacy Policy, Terms, Data Deletion): the home page's
 *  "Messenger ink" header and footer around the page content. */
export default function SiteShell({ children }) {
  const { data: plans } = useQuery({ queryKey: ["public_plans"], queryFn: fetchPublicPlans, staleTime: 5 * 60_000 });
  return (
    <div className="nx flex min-h-screen flex-col overflow-x-hidden pb-24 font-sans lg:pb-0">
      <header className="sticky top-0 z-30 border-b-2 border-[var(--ink)] bg-[var(--paper)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo className="h-10 w-14 sm:h-11 sm:w-16" />
            <span className="hidden min-[360px]:inline text-lg font-black tracking-tight sm:text-xl">{APP_NAME}</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/" className="nx-btn nx-btn-ghost whitespace-nowrap !px-3.5 !py-2 !text-[13px] sm:!px-[1.4rem] sm:!text-sm">
              Back to home
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">{children}</main>
      <HomeFooter navLinks={HOME_LINKS} />
      <MobileTabs hasPricing={!!plans?.length} />
    </div>
  );
}

/** Title block shared by the text pages. */
export function PageTitle({ tag, title, note }) {
  return (
    <div className="mb-10">
      <p className="nx-tag">{tag}</p>
      <h1 className="mt-3 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
        <span className="nx-mark">{title}</span>
      </h1>
      {note && <p className="mt-5 text-base text-[var(--muted)]">{note}</p>}
    </div>
  );
}

/** The outlined card that holds the page text. */
export function TextCard({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border-2 border-[var(--ink)] bg-[var(--card)] p-6 shadow-[6px_6px_0_var(--ink)] sm:p-10 ${className}`}>
      {children}
    </div>
  );
}
