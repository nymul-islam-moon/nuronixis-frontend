const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/**
 * The Nuronixis logo, drawn in code: a lime tile holding an "N" built from neurons (four
 * cell nodes joined by connections, with dendrite branches). It is inline SVG, so it stays sharp at every size and needs no image
 * file. Callers pass size and rounding via className (e.g. "w-10 h-10 rounded-xl"). The same
 * drawing is public/favicon.svg, used as the browser tab icon.
 */
export default function BrandLogo({ className = "w-10 h-10 rounded-xl", alt = APP_NAME }) {
  return (
    <span role="img" aria-label={alt} className={`${className} inline-flex shrink-0 overflow-hidden`}>
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <rect width="64" height="64" fill="#c6f432" />
        <path d="M18 46V18l28 28V18" fill="none" stroke="#0e1116" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><g stroke="#0e1116" strokeWidth="2" strokeLinecap="round"><path d="M18 18L10 10M46 18l8-8M18 46l-8 8M46 46l8 8"/></g><g fill="#0e1116"><circle cx="10" cy="10" r="2.4"/><circle cx="54" cy="10" r="2.4"/><circle cx="10" cy="54" r="2.4"/><circle cx="54" cy="54" r="2.4"/><circle cx="18" cy="18" r="6.2"/><circle cx="46" cy="18" r="6.2"/><circle cx="18" cy="46" r="6.2"/><circle cx="46" cy="46" r="6.2"/></g><g fill="#c6f432"><circle cx="18" cy="18" r="2.4"/><circle cx="46" cy="18" r="2.4"/><circle cx="18" cy="46" r="2.4"/><circle cx="46" cy="46" r="2.4"/></g>
      </svg>
    </span>
  );
}
