import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSiteLang } from "../i18n/siteLang";
import { HOME_TEXT } from "../i18n/homeText";

const TAB_ICONS = {
  top: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  features: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  "how-it-works": "M5 5a2 2 0 100 .01M19 19a2 2 0 100 .01M7 5h6a4 4 0 010 8H9a4 4 0 000 8h8",
  pricing: "M20 12l-8 8-9-9V4h7l10 8zM8 8h.01",
  contact: "M4 5h16v11H9l-5 4z",
};
const TABS = [
  { id: "top", key: "top" },
  { id: "features", key: "features" },
  { id: "how-it-works", key: "start" },
  { id: "pricing", key: "pricing" },
  { id: "contact", key: "contact" },
];

// Phones and tablets: a bottom tab bar in the thumb zone (sticky at the end of the page, so it stays
// on screen while scrolling and sits below the footer at the very end, never over it), the same on every public page.
// On the home page (`onHome`) it scrolls and highlights the section on screen; on the other
// pages each tab is a link to that section of the home page.
export default function MobileTabs({ hasPricing, onHome = false }) {
  const [lang] = useSiteLang();
  const labels = HOME_TEXT[lang].tabs;
  const tabs = TABS.filter((t) => t.id !== "pricing" || hasPricing).map((t) => ({ ...t, label: labels[t.key] }));
  const [active, setActive] = useState("top");

  useEffect(() => {
    if (!onHome || !("IntersectionObserver" in window)) return undefined;
    const els = tabs.map((t) => document.getElementById(t.id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [hasPricing, onHome]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(id);
  };

  return (
    <nav
      aria-label="Page sections"
      lang={lang}
      className="sticky bottom-0 z-30 flex gap-1 border-t-2 border-[var(--ink)] bg-[var(--card)] px-2 pt-1.5 lg:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {tabs.map((t) => {
        const on = onHome && active === t.id;
        const cls = `flex min-h-[3.5rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition-colors active:scale-95 ${on ? "bg-[var(--spark)] text-black" : "text-[var(--muted)]"}`;
        const icon = (
          <svg className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d={TAB_ICONS[t.id]} />
          </svg>
        );
        return onHome ? (
          <button key={t.id} type="button" onClick={() => go(t.id)} aria-current={on ? "true" : undefined} className={cls}>
            {icon}
            {t.label}
          </button>
        ) : (
          <Link key={t.id} to={t.id === "top" ? "/" : `/#${t.id}`} className={cls}>
            {icon}
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
