import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicPlans } from "../api";
import ThemeToggle from "../components/ThemeToggle";
import BrandLogo from "../components/BrandLogo";
import CompanyBlock from "../components/CompanyBlock";
import HomeFooter from "../components/HomeFooter";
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
    <section id="pricing" className="scroll-mt-20 border-y-2 border-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <p className="nx-tag">04 — Pricing</p>
        <h2 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight">Simple pricing. <span className="nx-mark">No surprises.</span></h2>
        <p className="mt-4 max-w-2xl text-base text-[var(--muted)]">
          Fixed monthly price. Server, AI, unlimited messages, and everything you need to sell. Pick a plan and go.
        </p>
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {plans.map((p) => (
            <div key={p.code} className="nx-card flex flex-col p-7">
              <h3 className="text-lg font-black">{p.name}</h3>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-5xl font-black tracking-tight">{fmtBdt(p.price_bdt)}</span>
                <span className="text-sm font-semibold text-[var(--muted)]">/ {p.duration_days} days</span>
              </div>
              {p.description && <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{p.description}</p>}
              <ul className="mt-6 flex-1 space-y-3 border-t-2 border-dashed border-[var(--ink)]/30 pt-6 text-sm">
                {[
                  `Up to ${fmtN(p.base_messages)} messages per cycle`,
                  "Instant AI replies, 24/7",
                  `Manage up to ${fmtN(p.max_products)} products`,
                  `${p.duration_days} days of 24/7 automation`,
                ].map((t) => (
                  <li key={t} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-[var(--ink)] bg-[var(--spark)] text-[11px] font-black text-black">✓</span>
                    <span className="font-semibold">{t}</span>
                  </li>
                ))}
              </ul>
              <Link to="/page/login" className="nx-btn mt-8 w-full">Get started</Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


const MARQUEE = ["Bangla", "English", "Banglish", "bKash", "Nagad", "Cash on delivery", "Messenger", "24/7", "Orders to your dashboard", "You stay in control"];

// A looping, CSS-only demo conversation: what the customer types, what the assistant does.
function ChatDemo() {
  const them = "nx-msg max-w-[82%] rounded-2xl rounded-bl-md border-2 border-[var(--ink)] bg-[var(--card)] px-4 py-2.5 text-sm font-semibold";
  const me = "nx-msg ml-auto max-w-[82%] rounded-2xl rounded-br-md border-2 border-[var(--ink)] bg-[var(--signal)] px-4 py-2.5 text-sm font-semibold text-white";
  return (
    <div className="nx-card relative mx-auto w-full max-w-sm overflow-hidden p-0" aria-label="Demo conversation">
      <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] bg-[var(--spark)] px-4 py-3 text-black">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-black bg-white text-sm font-black">N</span>
        <div className="leading-tight">
          <p className="text-sm font-black">Your Page</p>
          <p className="text-[11px] font-semibold opacity-70">Active now · replies instantly</p>
        </div>
        <span className="ml-auto rounded-full border-2 border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">demo</span>
      </div>
      <div className="flex min-h-[26rem] flex-col gap-3 bg-[var(--paper)] p-4">
        <div className={me} style={{ "--d": "0.4s" }}>bhai miniket chal ache?</div>
        <div className={them} style={{ "--d": "1.6s" }}>
          জি আছে! 🌾<br />
          <span className="mt-1 block rounded-xl border-2 border-dashed border-[var(--ink)] p-2 text-xs">
            Miniket Rice Premium 5kg<br /><b>৳370</b> <s className="opacity-50">৳390</s> · In stock ✅
          </span>
        </div>
        <div className={me} style={{ "--d": "3s" }}>2 ta dao</div>
        <div className={them} style={{ "--d": "4.2s" }}>কার্টে যোগ করতে লিখুন:<br /><b className="font-mono text-xs">Miniket Rice Premium 5kg (2)</b></div>
        <div className={me} style={{ "--d": "5.6s" }}>Place Order</div>
        <div className={them} style={{ "--d": "6.8s" }}>ফর্মটি পূরণ করে পাঠান 📝 Name, phone, address, payment…</div>
        <div className={`${them} !border-[var(--ink)] !bg-[var(--spark)] !text-black`} style={{ "--d": "8.4s" }}>
          ধন্যবাদ! 🙏 অর্ডার পেয়েছি ✅ <b>#4821 7392 05</b>
        </div>
        <div className="nx-msg nx-typing mt-auto text-[11px] font-semibold text-[var(--muted)]" style={{ "--d": "9.4s" }}>
          Owner confirms the payment in the dashboard <span /><span /><span />
        </div>
      </div>
    </div>
  );
}

const TAB_ICONS = {
  top: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  features: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  "how-it-works": "M5 5a2 2 0 100 .01M19 19a2 2 0 100 .01M7 5h6a4 4 0 010 8H9a4 4 0 000 8h8",
  pricing: "M20 12l-8 8-9-9V4h7l10 8zM8 8h.01",
  contact: "M4 5h16v11H9l-5 4z",
};
const TABS = [
  { id: "top", label: "Home" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "Steps" },
  { id: "pricing", label: "Pricing" },
  { id: "contact", label: "Contact" },
];

// Phones only: a bottom tab bar in the thumb zone. The tab of the section on screen is highlighted.
function MobileTabs({ hasPricing }) {
  const tabs = TABS.filter((t) => t.id !== "pricing" || hasPricing);
  const [active, setActive] = useState("top");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const els = tabs.map((t) => document.getElementById(t.id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [hasPricing]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(id);
  };

  return (
    <nav
      aria-label="Page sections"
      className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t-2 border-[var(--ink)] bg-[var(--card)] px-2 pt-1.5 lg:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {tabs.map((t) => {
        const on = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => go(t.id)}
            aria-current={on ? "true" : undefined}
            className={`flex min-h-[3.5rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition-colors active:scale-95 ${on ? "bg-[var(--spark)] text-black" : "text-[var(--muted)]"}`}
          >
            <svg className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d={TAB_ICONS[t.id]} />
            </svg>
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}

function SectionHead({ tag, title, body }) {
  return (
    <div className="max-w-3xl">
      <p className="nx-tag">{tag}</p>
      <h2 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight leading-[1.05]">{title}</h2>
      {body && <p className="mt-4 text-base text-[var(--muted)]">{body}</p>}
    </div>
  );
}

const BENTO = ["lg:col-span-2", "", "", "lg:col-span-2", "", "lg:col-span-2"];

export default function Home() {
  const { data: plans } = useQuery({ queryKey: ["public_plans"], queryFn: fetchPublicPlans, staleTime: 5 * 60_000 });
  const hasPricing = !!plans?.length;

  return (
    <div className="nx min-h-screen overflow-x-hidden pb-24 font-sans lg:pb-0">
      {/* Header — section links on desktop; on phones a slim bar (the tabs are at the bottom). */}
      <header className="sticky top-0 z-30 border-b-2 border-[var(--ink)] bg-[var(--paper)]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3">
            <BrandLogo className="h-10 w-14 sm:h-11 sm:w-16" />
            <span className="hidden min-[360px]:inline text-lg sm:text-xl font-black tracking-tight">{APP_NAME}</span>
          </a>
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-bold hover:bg-[var(--spark)] hover:text-black transition-colors">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/page/login" className="nx-btn whitespace-nowrap !px-3.5 !py-2 !text-[13px] lg:!px-[1.4rem] lg:!text-sm">Get started</Link>
          </div>
        </div>
      </header>

      <MobileTabs hasPricing={hasPricing} />

      {/* Hero */}
      <section id="top" className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-16 lg:grid-cols-[1.15fr_0.85fr] scroll-mt-20">
        <div>
          <p className="nx-tag">AI sales assistant · for Facebook Pages</p>
          <h1 className="mt-5 text-[2.6rem] sm:text-6xl lg:text-7xl font-black leading-[0.98] tracking-tight">
            Your Page gets a <span className="nx-mark">sales brain.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg text-[var(--muted)]">
            Customers message in Bangla, English or Banglish. {APP_NAME} finds the product, answers, takes the order on Messenger — and you just confirm the payment. No website. No scattered panels.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-4">
            <Link to="/page/login" className="nx-btn">
              Get started
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </Link>
            <a href="#how-it-works" className="nx-btn nx-btn-ghost">See how it works</a>
          </div>
          <p className="mt-6 text-sm font-semibold text-[var(--muted)]">Everything on Meta · AI never touches your money · you confirm every order.</p>
        </div>
        <ChatDemo />
      </section>

      {/* Scrolling strip */}
      <div className="overflow-hidden border-y-2 border-[var(--ink)] bg-[var(--block)] py-3 text-[var(--block-fg)]" aria-hidden="true">
        <div className="nx-marquee">
          {[...MARQUEE, ...MARQUEE].map((w, i) => (
            <span key={i} className="mx-6 flex items-center gap-6 whitespace-nowrap text-lg font-black uppercase tracking-wide">
              {w}<span className="text-[var(--spark)]">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Feature bento */}
      <section id="features" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead tag="01 — Features" title={<>One platform. <span className="nx-mark">Everything</span> you need.</>}
          body="No separate e-commerce websites. No multiple panels to manage. Sell on Meta. Keep it simple." />
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <div key={f.title} className={`nx-card p-6 ${BENTO[i] || ""}`}>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--ink)] bg-[var(--spark)] text-black">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">{f.icon}</svg>
              </div>
              <h3 className="mt-5 text-lg font-black leading-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works — a connected trail of nodes */}
      <section id="how-it-works" className="scroll-mt-20 border-y-2 border-[var(--ink)] bg-[var(--card)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <SectionHead tag="02 — How it works" title={<>From connection to <span className="nx-mark">first sale.</span></>}
            body="Get up and selling in minutes, not months. Four simple steps." />
          <ol className="relative ml-6 mt-14 space-y-10 border-l-[3px] border-dashed border-[var(--ink)] pl-8 sm:pl-12">
            {STEPS.map((st) => (
              <li key={st.n} className="relative">
                <span className="absolute -left-[3.5rem] sm:-left-[4.5rem] top-0 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[var(--ink)] bg-[var(--spark)] text-lg font-black text-black shadow-[3px_3px_0_var(--ink)]">
                  {st.n}
                </span>
                <h3 className="text-xl sm:text-2xl font-black">{st.title}</h3>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--muted)]">{st.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <PricingSection />

      {/* Why */}
      <section id="why" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead tag="03 — The name" title={<>Why <span className="nx-mark">{APP_NAME}?</span></>}
          body={`Like a brain controls your whole body automatically, ${APP_NAME} controls your whole business from one place.`} />
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            ["01", "One brain", "Your dashboard is the brain. Orders, inventory, customers, growth — all visible in one place."],
            ["02", "Automatic neurons", "Our AI handles customer messages, product searches and order collection 24/7, without you."],
            ["03", "A whole body", "Sales, customer service, order management, growth — your business runs like a healthy nervous system."],
          ].map(([n, t, b]) => (
            <div key={n} className="nx-card p-7">
              <span className="font-mono text-6xl font-black leading-none text-transparent [-webkit-text-stroke:2px_var(--ink)]">{n}</span>
              <h3 className="mt-5 text-xl font-black">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-[var(--ink)] bg-[var(--block)] px-6 py-14 text-center text-[var(--block-fg)] shadow-[8px_8px_0_var(--spark)] sm:px-12">
          <h2 className="mx-auto max-w-3xl text-3xl sm:text-5xl font-black leading-[1.05] tracking-tight">
            Built for your growth, <span className="text-[var(--spark)]">not our profit.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base opacity-80">
            We automate the repetitive work so you can focus on your customers and products. Every sale, every decision stays in your control.
          </p>
          <Link to="/page/login" className="nx-btn mt-8 !border-[var(--block-fg)] !shadow-[4px_4px_0_var(--block-fg)]">Join now. It takes 5 minutes.</Link>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-20">
        <div className="nx-card flex flex-col items-start gap-6 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="nx-tag">05 — Contact</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black">Have questions?</h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--muted)]">
              Want to join {APP_NAME}? Ask about pricing or features — message us directly on Messenger.
            </p>
            <CompanyBlock className="mt-4" />
          </div>
          <a href={SUPPORT_PAGE_URL} target="_blank" rel="noopener noreferrer" className="nx-btn shrink-0">
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3Zm.9 11.2-2.3-2.4-4.4 2.4 4.9-5.1 2.3 2.4 4.3-2.4-4.8 5.1Z" /></svg>
            Message us on Messenger
          </a>
        </div>
      </section>

      <HomeFooter navLinks={NAV_LINKS} />
    </div>
  );
}
