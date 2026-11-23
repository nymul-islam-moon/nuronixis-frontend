import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchHomeContent, fetchPublicPlans } from "../api";
import FaqSection from "../components/home/FaqSection";
import ReviewsSection from "../components/home/ReviewsSection";
import OfferBanner from "../components/home/OfferBanner";
import ThemeToggle from "../components/ThemeToggle";
import LangToggle from "../components/LangToggle";
import BrandLogo from "../components/BrandLogo";
import CompanyBlock from "../components/CompanyBlock";
import HomeFooter from "../components/HomeFooter";
import MobileTabs from "../components/MobileTabs";
import { SUPPORT_PAGE_URL } from "../constants/legal";
import { useSiteLang } from "../i18n/siteLang";
import { HOME_TEXT, fill, num } from "../i18n/homeText";

// The public home page, in English and Bangla (the toggle in the header). It tells a shop owner what they get —
// never how Nuronixis AI works inside.

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

const ICONS = [
  "M13 10V3L4 14h7v7l9-11h-7z",
  "M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-6l-4 4v-4z",
  "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  "M3 10h18M7 15h1m4 0h1m-7 4h12a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
];

function Mark({ children }) {
  return <span className="nx-mark">{children}</span>;
}

function SectionHead({ tag, title1, mark, body }) {
  return (
    <div className="max-w-3xl">
      <p className="nx-tag">{tag}</p>
      <h2 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight leading-[1.1] text-balance">{title1}<Mark>{mark}</Mark></h2>
      {body && <p className="mt-4 text-base text-[var(--muted)]">{body}</p>}
    </div>
  );
}

// A short, looping demo chat: a question, the answer, the order. Nothing about how it works inside.
function ChatDemo({ t }) {
  const them = "nx-msg max-w-[82%] rounded-2xl rounded-bl-md border-2 border-[var(--ink)] bg-[var(--card)] px-4 py-2.5 text-sm font-semibold";
  const me = "nx-msg ml-auto max-w-[82%] rounded-2xl rounded-br-md border-2 border-[var(--ink)] bg-[var(--signal)] px-4 py-2.5 text-sm font-semibold text-white";
  return (
    <div className="nx-card relative mx-auto w-full max-w-sm overflow-hidden p-0" aria-label="Demo conversation" lang="bn">
      <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] bg-[var(--spark)] px-4 py-3 text-black">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-black bg-white text-sm font-black">N</span>
        <div className="leading-tight">
          <p className="text-sm font-black">{t.demo.page}</p>
          <p className="text-[11px] font-semibold opacity-70">{t.demo.status}</p>
        </div>
        <span className="ml-auto rounded-full border-2 border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">{t.demo.badge}</span>
      </div>
      <div className="flex min-h-[24rem] flex-col gap-3 bg-[var(--paper)] p-4">
        <div className={me} style={{ "--d": "0.4s" }}>bhai miniket chal ache?</div>
        <div className={them} style={{ "--d": "1.6s" }}>
          জি আছে! 🌾
          <span className="mt-1 block rounded-xl border-2 border-dashed border-[var(--ink)] p-2 text-xs">
            Miniket Rice 5kg · <b>৳370</b> <s className="opacity-50">৳390</s>
          </span>
        </div>
        <div className={me} style={{ "--d": "3s" }}>2 ta nibo</div>
        <div className={them} style={{ "--d": "4.2s" }}>অবশ্যই! 😊 অর্ডার করতে আপনার নাম, ফোন আর ঠিকানা দিন।</div>
        <div className={`${them} !bg-[var(--spark)] !text-black`} style={{ "--d": "5.8s" }}>ধন্যবাদ! 🙏 আপনার অর্ডার পেয়েছি ✅</div>
        <div className="nx-msg nx-typing mt-auto text-[11px] font-semibold text-[var(--muted)]" style={{ "--d": "7s" }}>
          {t.demo.footer} <span /><span /><span />
        </div>
      </div>
    </div>
  );
}

// Loss aversion, honestly: the owner's own numbers, a stated assumption (1 order in 10 chats), clearly an estimate.
function LossCalculator({ t, lang }) {
  const [perDay, setPerDay] = useState(60);
  const [missedPct, setMissedPct] = useState(25);
  const lost = Math.round(perDay * 30 * (missedPct / 100) * 0.1);
  const slider = "mt-3 w-full accent-[var(--signal)]";
  return (
    <section id="loss" className="scroll-mt-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <SectionHead tag={t.loss.tag} title1={t.loss.title1} mark={t.loss.titleMark} body={t.loss.body} />
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="nx-card space-y-8 p-6 sm:p-8">
          <label className="block" htmlFor="loss-messages">
            <span className="flex items-baseline justify-between gap-3 text-sm font-black">
              {t.loss.messages}<span className="text-2xl tabular-nums" data-testid="loss-messages-value">{num(perDay, lang)}</span>
            </span>
            <input id="loss-messages" type="range" min="10" max="300" step="10" value={perDay} onChange={(e) => setPerDay(+e.target.value)} className={slider} />
          </label>
          <label className="block" htmlFor="loss-missed">
            <span className="flex items-baseline justify-between gap-3 text-sm font-black">
              {t.loss.missed}<span className="text-2xl tabular-nums">{num(missedPct, lang)}%</span>
            </span>
            <input id="loss-missed" type="range" min="5" max="60" step="5" value={missedPct} onChange={(e) => setMissedPct(+e.target.value)} className={slider} />
          </label>
        </div>
        <div className="flex flex-col justify-center rounded-[1.5rem] border-2 border-[var(--ink)] bg-[var(--block)] p-6 text-[var(--block-fg)] shadow-[6px_6px_0_var(--coral)] sm:p-8">
          <p className="text-6xl font-black tabular-nums text-[var(--coral)] sm:text-7xl" data-testid="loss-result">≈ {num(lost, lang)}</p>
          <p className="mt-2 text-lg font-black">{t.loss.result}</p>
          <p className="mt-4 text-xs leading-relaxed opacity-70">{t.loss.note}</p>
        </div>
      </div>
    </section>
  );
}

function Compare({ t }) {
  const col = (title, items, good) => (
    <div className={`nx-card p-6 sm:p-7 ${good ? "!bg-[var(--spark)] text-black" : ""}`}>
      <h3 className="text-lg font-black">{title}</h3>
      <ul className="mt-5 space-y-3">
        {items.map((x) => (
          <li key={x} className="flex items-start gap-3 text-sm font-semibold">
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-[11px] font-black
              ${good ? "border-black bg-white text-black" : "border-[var(--ink)] text-[var(--coral)]"}`}>{good ? "✓" : "✕"}</span>
            <span className={good ? "" : "text-[var(--muted)]"}>{x}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="border-y-2 border-[var(--ink)] bg-[var(--card)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead tag={t.compare.tag} title1={t.compare.title1} mark={t.compare.titleMark} />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {col(t.compare.without, t.compare.withoutItems, false)}
          {col(t.compare.with, t.compare.withItems, true)}
        </div>
      </div>
    </section>
  );
}

// Real plans from the admin's Plans screen (only marketing-safe fields come from the public endpoint).
function Pricing({ t, lang, plans }) {
  if (!plans?.length) return null;
  const bdt = (n) => `৳${num(n, lang)}`;
  const popular = plans.length >= 3 ? 1 : -1;
  return (
    <section id="pricing" className="scroll-mt-20 border-y-2 border-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead tag={t.pricing.tag} title1={t.pricing.title1} mark={t.pricing.titleMark} body={t.pricing.body} />
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p, i) => (
            <div key={p.code} className={`nx-card relative flex flex-col p-7 ${i === popular ? "!shadow-[6px_6px_0_var(--signal)]" : ""}`} data-testid="plan-card">
              {i === popular && (
                <span className="absolute -top-3.5 left-6 rounded-full border-2 border-[var(--ink)] bg-[var(--signal)] px-3 py-0.5 text-[11px] font-black text-white">{t.pricing.popular}</span>
              )}
              <h3 className="text-lg font-black">{p.name}</h3>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-5xl font-black tracking-tight">{bdt(p.price_bdt)}</span>
                <span className="text-sm font-semibold text-[var(--muted)]">/ {num(p.duration_days, lang)} {t.pricing.days}</span>
              </div>
              {p.duration_days > 0 && (
                <p className="mt-1 text-sm font-bold text-[var(--signal)] dark:text-[#8fa0ff]">
                  {fill(t.pricing.perDay, { price: bdt(Math.ceil(p.price_bdt / p.duration_days)) })}
                </p>
              )}
              {p.description && <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{p.description}</p>}
              <ul className="mt-6 flex-1 space-y-3 border-t-2 border-dashed border-[var(--ink)]/30 pt-6 text-sm">
                {t.pricing.features.map((f) => fill(f, { messages: num(p.base_messages, lang), products: num(p.max_products, lang), days: num(p.duration_days, lang) })).map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-[var(--ink)] bg-[var(--spark)] text-[11px] font-black text-black">✓</span>
                    <span className="font-semibold">{f}</span>
                  </li>
                ))}
              </ul>
              <Link to="/shop/sign-in" className="nx-btn mt-8 w-full">{t.cta}</Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [lang] = useSiteLang();
  const t = HOME_TEXT[lang];
  const { data: plans } = useQuery({ queryKey: ["public_plans"], queryFn: fetchPublicPlans, staleTime: 5 * 60_000 });
  const hasPricing = !!plans?.length;
  const { data: content } = useQuery({ queryKey: ["home-content"], queryFn: fetchHomeContent, staleTime: 5 * 60_000 });
  const faqs = content?.faqs || [];
  const reviews = content?.reviews || [];
  const { hash } = useLocation();

  const navLinks = [
    { href: "#features", label: t.nav.features },
    { href: "#how-it-works", label: t.nav.start },
    ...(reviews.length ? [{ href: "#reviews", label: t.nav.reviews }] : []),
    ...(hasPricing ? [{ href: "#pricing", label: t.nav.pricing }] : []),
    ...(faqs.length ? [{ href: "#faq", label: t.nav.faq }] : []),
    { href: "#contact", label: t.nav.contact },
  ];

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // Arriving from another page with /#section (the phone tabs or the footer): scroll to that section.
  useEffect(() => {
    if (!hash) return undefined;
    const timer = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    return () => clearTimeout(timer);
  }, [hash]);

  return (
    <div className="nx min-h-screen overflow-x-clip font-sans pb-24 lg:pb-0" lang={lang} data-testid="home">
      <OfferBanner offer={content?.offer} lang={lang} cta={t.cta} />
      <header className="sticky top-0 z-30 border-b-2 border-[var(--ink)] bg-[var(--paper)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-3">
            <BrandLogo className="h-10 w-14 shrink-0 sm:h-11 sm:w-16" />
            <span className="hidden text-lg font-black tracking-tight sm:inline sm:text-xl">{APP_NAME}</span>
          </a>
          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-bold transition-colors hover:bg-[var(--spark)] hover:text-black">{l.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LangToggle />
            <ThemeToggle />
            <Link to="/shop/sign-in" className="nx-btn hidden whitespace-nowrap !px-3.5 !py-2 !text-[13px] sm:inline-flex lg:!px-[1.4rem] lg:!text-sm">{t.cta}</Link>
          </div>
        </div>
      </header>

      {/* Hero: the owner's pain, then the relief */}
      <section id="top" className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:px-8">
        <div>
          <p className="nx-tag">{t.hero.tag}</p>
          <h1 className="mt-5 text-[2.4rem] font-black leading-[1.08] tracking-tight text-balance sm:text-6xl lg:text-[4.2rem]" data-testid="hero-title">
            {t.hero.title1}<Mark>{t.hero.titleMark}</Mark>{t.hero.title2}
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-[var(--muted)]">{t.hero.body}</p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link to="/shop/sign-in" className="nx-btn" data-testid="hero-cta">
              {t.cta}
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </Link>
            <a href="#features" className="nx-btn nx-btn-ghost">{t.ctaSecondary}</a>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
            {t.hero.trust.map((x) => (
              <li key={x} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--spark)] text-[11px] text-black">✓</span>{x}</li>
            ))}
          </ul>
        </div>
        <ChatDemo t={t} />
      </section>

      <div className="overflow-hidden border-y-2 border-[var(--ink)] bg-[var(--block)] py-3 text-[var(--block-fg)]" aria-hidden="true">
        <div className="nx-marquee">
          {[...t.marquee, ...t.marquee].map((w, i) => (
            <span key={i} className="mx-6 flex items-center gap-6 whitespace-nowrap text-lg font-black uppercase tracking-wide">
              {w}<span className="text-[var(--spark)]">✦</span>
            </span>
          ))}
        </div>
      </div>

      <LossCalculator t={t} lang={lang} />
      <Compare t={t} />

      {/* What you get: outcomes only */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <SectionHead tag={t.features.tag} title1={t.features.title1} mark={t.features.titleMark} body={t.features.body} />
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.items.map(([title, body], i) => (
            <div key={title} className="nx-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--ink)] bg-[var(--spark)] text-black">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={ICONS[i]} /></svg>
              </div>
              <h3 className="mt-5 text-lg font-black leading-tight">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How to start: three simple steps with real times */}
      <section id="how-it-works" className="scroll-mt-20 border-y-2 border-[var(--ink)] bg-[var(--card)]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <SectionHead tag={t.steps.tag} title1={t.steps.title1} mark={t.steps.titleMark} />
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {t.steps.items.map(([title, body, time], i) => (
              <li key={title} className="nx-card relative p-6 pt-8">
                <span className="absolute -top-5 left-6 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--ink)] bg-[var(--spark)] text-lg font-black text-black shadow-[3px_3px_0_var(--ink)]">{num(i + 1, lang)}</span>
                <span className="absolute right-5 top-5 rounded-full border-2 border-[var(--ink)] px-2 py-0.5 text-[11px] font-black">{time}</span>
                <h3 className="mt-2 text-xl font-black">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Peace of mind */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <SectionHead tag={t.control.tag} title1={t.control.title1} mark={t.control.titleMark} />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {t.control.items.map(([title, body]) => (
            <div key={title} className="rounded-[1.25rem] border-2 border-dashed border-[var(--ink)] p-6">
              <h3 className="text-lg font-black">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <ReviewsSection reviews={reviews} lang={lang} t={t} />
      <Pricing t={t} lang={lang} plans={plans} />
      <FaqSection faqs={faqs} lang={lang} t={t} />

      {/* Final call to action */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-[var(--ink)] bg-[var(--block)] px-6 py-14 text-center text-[var(--block-fg)] shadow-[8px_8px_0_var(--spark)] sm:px-12">
          <h2 className="mx-auto max-w-3xl text-3xl font-black leading-[1.1] tracking-tight text-balance sm:text-5xl">
            {t.finalCta.title1}<span className="text-[var(--spark)]">{t.finalCta.titleMark}</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base opacity-80">{t.finalCta.body}</p>
          <Link to="/shop/sign-in" className="nx-btn mt-8 !border-[var(--block-fg)] !shadow-[4px_4px_0_var(--block-fg)]">{t.finalCta.button}</Link>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-20 sm:px-6 lg:px-8">
        <div className="nx-card flex flex-col items-start gap-6 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="nx-tag">{t.contact.tag}</p>
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">{t.contact.title}</h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--muted)]">{t.contact.body}</p>
            <CompanyBlock className="mt-4" />
          </div>
          <a href={SUPPORT_PAGE_URL} target="_blank" rel="noopener noreferrer" className="nx-btn shrink-0">
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3Zm.9 11.2-2.3-2.4-4.4 2.4 4.9-5.1 2.3 2.4 4.3-2.4-4.8 5.1Z" /></svg>
            {t.contact.button}
          </a>
        </div>
      </section>

      <HomeFooter navLinks={navLinks} />
      <MobileTabs hasPricing={hasPricing} onHome />
    </div>
  );
}
