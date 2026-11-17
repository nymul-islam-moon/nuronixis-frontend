import { useState } from "react";

/** The search text names this product code? Accepts `P101`, `p101`, `101`, `#101` and `[P101]`. */
export function matchesCode(code, query) {
  if (!code) return false;
  const q = String(query || "").trim().toLowerCase().replace(/[[\]#\s-]/g, "").replace(/^p/, "");
  return q !== "" && /^\d+$/.test(q) && q === String(code);
}

// The product's short code (what customers type in Messenger, like P101), shown before its name.
// Set apart from the name (monospace, outlined) and copied with one click, e.g. to search for it on Products.
export default function ProductCode({ code, className = "" }) {
  const [copied, setCopied] = useState(false);
  if (!code) return null;
  const text = `P${code}`;
  const copy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1200); }).catch(() => {});
  };
  return (
    <button type="button" onClick={copy} title={copied ? "Copied" : `Product code ${text} — click to copy`} data-testid="product-code"
      className={`inline-flex h-auto shrink-0 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-black leading-none tracking-wide text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20 ${className}`}>
      {copied ? "Copied ✓" : text}
    </button>
  );
}
