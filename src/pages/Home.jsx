import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicPlans } from "../api";
import ThemeToggle from "../components/ThemeToggle";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

const FEATURES = [
  {
    title: "Understands Bangla, English & Banglish",
    body: "Customers write however they normally text — pure Bangla, English, or a mix. The assistant reads it all and replies naturally in kind.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-6l-4 4v-4z" />
    ),
  },
  {
    title: "Finds the right product, instantly",
    body: "Ask for a product by name, describe it loosely, or send a photo of what you want — the assistant searches your full catalog and points the customer straight to it.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
    ),
  },
  {
    title: "Takes the order, hands off to you",
    body: "The assistant collects name, phone, address, and payment reference right inside Messenger, then hands the confirmed order to your dashboard for you to verify and fulfill.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    ),
  },
  {
    title: "Built for local payments",
    body: "bKash, Nagad, and cash on delivery are handled the way your customers already expect — no forcing them onto an unfamiliar checkout flow.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h1m4 0h1m-7 4h12a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    ),
  },
  {
    title: "Upload your catalog in minutes",
    body: "Bring your products in through a simple upload — names, prices, images, descriptions — and the assistant is ready to sell them the same day.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    ),
  },
  {
    title: "One dashboard, every order",
    body: "See every conversation-turned-order in one place, track what's confirmed, and manage your product catalog without touching a spreadsheet.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM14 13a1 1 0 011-1h4a1 1 0 011 1v6a1 1 0 01-1 1h-4a1 1 0 01-1-1v-6z" />
    ),
  },
];

const STEPS = [
  {
    n: "1",
    title: "Connect your Facebook Page",
    body: "Link your Page and upload your product catalog — your business info, delivery charges, and payment methods set up once.",
  },
  {
    n: "2",
    title: "Customers message like always",
    body: "Nothing changes for your customers. They message your Page the same way they always have.",
  },
  {
    n: "3",
    title: "The assistant handles the conversation",
    body: "It answers product questions, helps them find what they want, and walks them through placing an order — in their own language.",
  },
  {
    n: "4",
    title: "You confirm and fulfill",
    body: "Confirmed orders land in your dashboard. You verify payment and ship — the assistant never touches money or inventory decisions.",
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
// public endpoint (no cost/profit internals, no worker_weight).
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
    <section id="pricing" className="bg-white dark:bg-gray-900/40 border-y border-gray-200 dark:border-gray-800">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Simple pricing that scales with you
          </h2>
          <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            One flat plan for a fixed window — server access, message allowance, and product capacity all included.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((p) => (
            <div
              key={p.code}
              className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 p-6 flex flex-col"
            >
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{p.name}</h3>
              <p className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">{fmtBdt(p.price_bdt)}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">/ {p.duration_days} days</span>
              </p>
              {p.description && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{p.description}</p>
              )}
              <ul className="mt-5 space-y-2 text-sm text-gray-600 dark:text-gray-300 flex-1">
                <li className="flex items-center gap-2">
                  <span className="text-brand-500">✓</span> Up to {fmtN(p.base_messages)} messages
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-brand-500">✓</span> Up to {fmtN(p.max_products)} products
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-brand-500">✓</span> {p.duration_days} days of server access
                </li>
              </ul>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center justify-center rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 transition-colors"
              >
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/nuronixis-logo.png" className="w-12 h-12 rounded-full object-cover shadow-sm" alt={APP_NAME} />
            <span className="text-lg font-bold text-gray-900 dark:text-white">{APP_NAME}</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 transition-colors shadow-sm shadow-brand-500/25"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-16 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-500/10 px-3 py-1 text-xs font-medium text-brand-600 dark:text-brand-400 mb-6">
          Built for Facebook Page businesses in Bangladesh
        </span>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-gray-900 dark:text-white leading-tight">
          Let your Messenger sell<br className="hidden sm:block" /> while you run your business
        </h1>
        <p className="mt-6 text-base sm:text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
          {APP_NAME} is an AI assistant for your Facebook Page. It answers customer messages in Bangla, English,
          or Banglish, helps them find the right product, and takes their order — so you spend less time typing
          replies and more time fulfilling them.
        </p>
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600 transition-colors shadow-lg shadow-brand-500/25"
          >
            Get Started
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 px-6 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-800 transition-colors"
          >
            See how it works
          </a>
        </div>
      </section>

      {/* Feature grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Everything your Page needs to sell on Messenger
          </h2>
          <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            No new app for your customers to learn. No inventory system to migrate. Just a smarter inbox.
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
      <section id="how-it-works" className="bg-white dark:bg-gray-900/40 border-y border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              From product upload to confirmed order
            </h2>
            <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-gray-400">
              Four steps, and your Page is handling conversations on its own.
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

      {/* Trust / control strip */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="rounded-2xl bg-gray-900 dark:bg-gray-800 px-6 sm:px-12 py-12 sm:py-14 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            You stay in control of every order
          </h2>
          <p className="mt-4 text-sm sm:text-base text-gray-300 max-w-2xl mx-auto">
            The assistant never processes payments or ships anything on its own. Every order it collects goes to
            your dashboard for you to verify and confirm — it's a conversation partner for your customers, not a
            replacement for your judgment.
          </p>
          <div className="mt-8">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors"
            >
              Start selling smarter
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/nuronixis-logo.png" className="w-8 h-8 rounded-full object-cover shadow-sm" alt={APP_NAME} />
            <span className="text-sm text-gray-500 dark:text-gray-400">
              © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
            <Link to="/privacy-policy" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
              Privacy Policy
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms-of-service" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
