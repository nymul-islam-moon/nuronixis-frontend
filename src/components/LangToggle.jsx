import { useSiteLang } from "../i18n/siteLang";

// One button: shows the OTHER language, so a click switches to it.
export default function LangToggle({ className = "" }) {
  const [lang, setLang] = useSiteLang();
  const next = lang === "bn" ? "en" : "bn";
  return (
    <button type="button" onClick={() => setLang(next)} data-testid="lang-toggle"
      aria-label={next === "bn" ? "বাংলায় দেখুন" : "View in English"}
      className="inline-flex h-10 items-center rounded-xl border-2 border-[var(--ink)] bg-[var(--card)] px-3 text-sm font-black text-[var(--ink)] transition-colors hover:bg-[var(--spark)] hover:text-black">
      <span lang={next}>{next === "bn" ? "বাংলা" : "English"}</span>
    </button>
  );
}
