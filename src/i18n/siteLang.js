import { useEffect, useState } from "react";

// The public site's language: "bn" (Bangla) or "en" (English). The visitor's choice is remembered; without one,
// visitors from Bangladesh (time zone or browser language) get Bangla, everyone else English.
const KEY = "site_lang";
const EVENT = "site-lang-change";

export function defaultLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "bn" || saved === "en") return saved;
  } catch { /* storage blocked: fall through */ }
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } })();
  const langs = (navigator.languages || [navigator.language || ""]).join(",").toLowerCase();
  const bnBrowser = langs.split(",").some((l) => l.trim().startsWith("bn"));
  return tz === "Asia/Dhaka" || bnBrowser ? "bn" : "en";
}

export function setSiteLang(lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* not remembered, still switched */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: lang }));
}

/** [lang, setLang]: every component using it switches together (header, page, footer, phone tabs). */
export function useSiteLang() {
  const [lang, setLang] = useState(defaultLang);
  useEffect(() => {
    const on = (e) => setLang(e.detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [lang, setSiteLang];
}
