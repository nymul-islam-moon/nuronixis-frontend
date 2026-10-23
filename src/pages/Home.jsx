import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicPlans } from "../api";
import ThemeToggle from "../components/ThemeToggle";
import BrandLogo from "../components/BrandLogo";
import CompanyBlock from "../components/CompanyBlock";
import { SUPPORT_PAGE_URL } from "../constants/legal";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#why", label: `Why ${APP_NAME}` },
  { href: "#contact", label: "Contact" },
];

const FEATURES = [
  {
    title: "Everything stays on Messenger",
    body: "Customers don't need to learn new apps or go to different websites. They message your Page the way they always do. That's it.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-6l-4 4v-4z" />
    ),
  },
  {
    title: "AI sells while you sleep",
    body: "Our AI understands customer requests in Bangla, English, or Banglish. Finds products, answers questions, and closes sales automatically. You just fulfill orders.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
    ),
  },
  {
    title: "One dashboard for everything",
    body: "All orders from Messenger land in your dashboard. No juggling spreadsheets, no jumping between platforms. Manage inventory, track sales, and grow — all in one place.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    ),
  },
  {
    title: "Upload once, sell forever",
    body: "Add your products once with names, prices, and photos. Our AI searches your catalog, recommends products, and handles the entire sales conversation.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    ),
  },
  {
    title: "Local payments built-in",
    body: "bKash, Nagad, cash on delivery — all handled the way your customers expect. No confusing checkout flows. Payment happens inside Messenger.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h1m4 0h1m-7 4h12a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    ),
  },
  {
    title: "You stay in control",
    body: "Every order goes to your dashboard. You verify, confirm, and decide when to ship. Our AI never touches money or makes decisions for you.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m7 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    ),
  },
];

const STEPS = [
  {
    n: "1",
    title: "Connect & Upload",
    body: "Link your Facebook Page and upload your products. That's it. No complex setup. Your catalog, delivery rates, and payment methods — all in one go.",
  },
  {
    n: "2",
    title: "Customers message naturally",
    body: "Your customers message your Page exactly like they always do. No app to download, no new website to bookmark. Everything stays on Messenger.",
  },
  {
    n: "3",
    title: "AI closes the sale",
    body: "Our assistant answers questions, finds products, takes payment info, and confirms orders — all inside Messenger. In Bangla, English, or Banglish.",
  },
  {
    n: "4",
    title: "You fulfill & grow",
    body: "Orders land in your dashboard. You verify and ship. Focus on growing, scaling, and building your brand — not on replying to messages.",
  },
];

function FeatureIcon({ children }) {
  return (
    <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center text-brand-500 dark:text-brand-400 shrink-0">
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        {children}
      </svg>
    </div>
  );
}

function fmtBdt(n) {
  return `৳${(n ?? 0).toLocaleString("en-BD")}`;
}

function fmtN(n) {
  return (n ?? 0).toLocaleString("en-BD");
}

// Real, live plan data — pulled from the same BundlePacks the admin manages,
// not hardcoded copy. Only marketing-safe fields are ever returned by the
// public endpoint (no cost/profit internals).
function PricingSection() {
  const { data: plans, isLoading, isError } = useQuery({
    queryKey: ["public_plans"],
    queryFn: fetchPublicPlans,
    staleTime: 5 * 60_000,
  });

  if (isLoading || isError || !plans || plans.length === 0) {
    return null; // no plans configured yet, or the request failed — don't show a broken section
  }

  return (
    <section id="pricing" className="scroll-mt-20 bg-white dark:bg-gray-900/40 border-y border-gray-200 dark:border-gray-800">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Simple pricing. No surprises.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            Fixed monthly price. Server, AI, unlimited messages, and everything you need to sell. Pick a plan and go.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((p) => (
            <div
              key={p.code}
              className="group relative rounded-3xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-white/5 backdrop-blur-xl p-8 flex flex-col overflow-hidden transition-all duration-300 hover:border-white/40 dark:hover:border-white/20 hover:bg-white/50 dark:hover:bg-white/10 shadow-xl dark:shadow-2xl hover:shadow-2xl dark:hover:shadow-3xl"
            >
              {/* Gradient background blur effect */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-brand-500/20 rounded-full blur-3xl pointer-events-none group-hover:bg-brand-500/30 transition-colors" />
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                {/* Plan name */}
                <h3 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
                  {p.name}
                </h3>

                {/* Price */}
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-4xl font-black text-gray-900 dark:text-white">
                    {fmtBdt(p.price_bdt)}
                  </span>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    / {p.duration_days} days
                  </span>
                </div>

                {/* Description */}
                {p.description && (
                  <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {p.description}
                  </p>
                )}

                {/* Features list */}
                <ul className="mt-7 space-y-4 flex-1">
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-500/20 flex items-center justify-center mt-0.5">
                      <span className="text-xs font-bold text-brand-600 dark:text-brand-400">✓</span>
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        Message Capacity
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        Up to {fmtN(p.base_messages)} messages per cycle
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-500/20 flex items-center justify-center mt-0.5">
                      <span className="text-xs font-bold text-brand-600 dark:text-brand-400">✓</span>
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        Response Speed
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        ⚡ Instant AI replies, 24/7
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-500/20 flex items-center justify-center mt-0.5">
                      <span className="text-xs font-bold text-brand-600 dark:text-brand-400">✓</span>
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        Product Catalog
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        Manage up to {fmtN(p.max_products)} products
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-500/20 flex items-center justify-center mt-0.5">
                      <span className="text-xs font-bold text-brand-600 dark:text-brand-400">✓</span>
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        Server Access
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        {p.duration_days} days of 24/7 automation
                      </p>
                    </div>
                  </li>
                </ul>

                {/* CTA Button */}
                <Link
                  to="/page/login"
                  className="mt-8 w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 px-6 py-3 text-sm font-bold text-white hover:from-brand-600 hover:to-brand-700 transition-all duration-300 shadow-lg hover:shadow-xl active:scale-95"
                >
                  Get Started
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-gray-50 dark:bg-gray-900">
      {/* Header — section links on desktop; a sidebar drawer on phones. */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/70 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3">
            <BrandLogo className="w-10 h-10 rounded-full shadow-sm" />
            <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">{APP_NAME}</span>
          </a>
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white transition-colors"
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMenuOpen(true)}
              className="md:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-600 dark:border-gray-800 dark:text-gray-300"
              aria-label="Open menu"
            >
              <svg className="fill-current" width="22" height="22" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd" d="M3.25 6C3.25 5.59 3.59 5.25 4 5.25h16a.75.75 0 0 1 0 1.5H4A.75.75 0 0 1 3.25 6Zm0 12c0-.41.34-.75.75-.75h16a.75.75 0 0 1 0 1.5H4a.75.75 0 0 1-.75-.75ZM4 11.25a.75.75 0 0 0 0 1.5h16a.75.75 0 0 0 0-1.5H4Z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Phone sidebar drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMenuOpen(false)} />
      )}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-gray-200 bg-white transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 md:hidden ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
        aria-hidden={!menuOpen}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <BrandLogo className="w-9 h-9 rounded-full" />
            <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">{APP_NAME}</span>
          </div>
          <button
            onClick={() => setMenuOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
            aria-label="Close menu"
          >
            <svg className="fill-current" width="20" height="20" viewBox="0 0 24 24">
              <path fillRule="evenodd" clipRule="evenodd" d="M6.22 7.28a.75.75 0 0 1 1.06-1.06L12 10.94l4.72-4.72a.75.75 0 1 1 1.06 1.06L13.06 12l4.72 4.72a.75.75 0 1 1-1.06 1.06L12 13.06l-4.72 4.72a.75.75 0 0 1-1.06-1.06L10.94 12 6.22 7.28Z" />
            </svg>
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-4">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Menu</p>
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
            >
              {l.label}
            </a>
          ))}
        </nav>
      </aside>

      {/* Hero */}
      <section id="top" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 sm:pt-24 pb-16 text-center scroll-mt-20">
        <span className="inline-flex items-center gap-1.5 rounded-full text-balance bg-brand-50 dark:bg-brand-500/10 px-3 py-1 text-xs font-medium text-brand-600 dark:text-brand-400 mb-6">
          Everything on Meta. No separate websites. No multiple panels.
        </span>
        <h1 className="text-[2.1rem] sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-tight">
          Sell on Messenger.<br className="hidden sm:block" /> Grow your business.
        </h1>
        <p className="mt-6 text-base sm:text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
          One platform. One place. Your customers message, our AI handles the sale. You focus on what matters — growing your business. No websites. No dashboards scattered everywhere. Just {APP_NAME}.
        </p>
        <div className="mt-9 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-xs sm:max-w-none mx-auto">
          <Link
            to="/page/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600 transition-colors shadow-lg shadow-brand-500/25"
          >
            Get Started
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 px-6 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-800 transition-colors"
          >
            See how it works
          </a>
        </div>
      </section>

      {/* Feature grid */}
      <section id="features" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            One platform. Everything you need.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            No separate e-commerce websites. No multiple panels to manage. Sell on Meta. Keep it simple.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 p-6 shadow-sm"
            >
              <FeatureIcon>{f.icon}</FeatureIcon>
              <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 bg-white dark:bg-gray-900/40 border-y border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              From connection to first sale
            </h2>
            <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
              Get up and selling in minutes, not months. Four simple steps.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <div key={s.n} className="relative">
                <div className="w-9 h-9 rounded-lg bg-brand-500 text-white text-sm font-bold flex items-center justify-center">
                  {s.n}
                </div>
                <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <PricingSection />

      {/* Why Nuronixis */}
      <section id="why" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Why {APP_NAME}?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            The name says it all. Like a brain controls your entire body automatically, {APP_NAME} controls your entire business from one place.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 p-6">
            <div className="text-4xl mb-4">🧠</div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">One Brain (Dashboard)</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Your dashboard is the brain. Everything flows through it. Orders, inventory, customers, growth — all visible in one place.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 p-6">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Automatic Neurons (AI)</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Like neurons firing automatically, our AI handles customer messages, product searches, and order collection 24/7 without you.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 p-6">
            <div className="text-4xl mb-4">💪</div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Full Body (Business)</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Sales, customer service, order management, growth — your entire business operates automatically, like a healthy nervous system.
            </p>
          </div>
        </div>
      </section>

      {/* Trust / control strip */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-6 sm:px-12 py-12 sm:py-14 text-center shadow-lg dark:shadow-xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Built for your growth, not our profit
          </h2>
          <p className="mt-4 text-sm sm:text-base text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            We automate the repetitive work so you can focus on what really matters — understanding your customers, improving products, and growing your business. Every sale, every decision stays in your control.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/page/login"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600 transition-colors shadow-lg shadow-brand-500/25"
            >
              Join now. It takes 5 minutes.
            </Link>
          </div>
        </div>
      </section>

      {/* Contact / Messenger Section */}
      <section id="contact" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Have Questions?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            Want to join {APP_NAME}? Have a question about pricing or features? Reach out to us directly on Messenger.
          </p>
          <div className="mt-8">
            <a
              href={SUPPORT_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-8 py-4 text-sm font-bold text-white transition-colors shadow-lg hover:shadow-xl"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
              </svg>
              Message us on Messenger
            </a>
          </div>
          <CompanyBlock className="mt-8" />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-8 h-8 rounded-full shadow-sm" />
            <span className="text-sm text-gray-500 dark:text-gray-400">
              © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </span>
          </div>
          <CompanyBlock className="text-xs" align="end" />
          <div className="flex flex-col sm:flex-row items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 whitespace-nowrap">
              <Link to="/privacy-policy" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
                Privacy Policy
              </Link>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <Link to="/terms-of-service" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
                Terms of Service
              </Link>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <Link to="/data-deletion" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
                Data Deletion
              </Link>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <a
                href={SUPPORT_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline flex items-center gap-1"
              >
                💬 Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
