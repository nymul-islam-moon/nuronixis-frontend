const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/**
 * The Nuronixis logo, drawn in code: a dark tile holding a neural web whose nodes and
 * connections form the letter N. It is inline SVG, so it stays sharp at every size and needs no image
 * file. Callers pass size and rounding via className (e.g. "w-10 h-10 rounded-xl"). The same
 * drawing is public/favicon.svg, used as the browser tab icon.
 */
export default function BrandLogo({ className = "w-10 h-10 rounded-xl", alt = APP_NAME }) {
  return (
    <span role="img" aria-label={alt} className={`${className} inline-flex shrink-0 overflow-hidden`}>
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <rect width="64" height="64" fill="#0e1116" />
        <rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="#c6f432" strokeOpacity=".55" strokeWidth="2" />
        <path d="M7 31L14 31M7 31L14 22M57 31L50 31M57 31L50 22M32 6L24.6 11.3M32 6L28.6 18.5M32 58L38.4 50.7M32 58L21 49" stroke="#c6f432" strokeOpacity=".4" strokeWidth=".8" fill="none"/><path d="M14 13L21 13M14 13L14 22M21 13L21 22M21 13L24.6 11.3M21 13L28.6 18.5M43 13L50 13M43 13L43 22M50 13L50 22M14 22L21 22M14 22L14 31M21 22L21 31M21 22L28.6 18.5M21 22L26.4 29.1M43 22L50 22M43 22L43 31M50 22L50 31M14 31L21 31M14 31L14 40M21 31L21 40M21 31L26.4 29.1M43 31L50 31M43 31L43 40M43 31L36.6 32.9M50 31L50 40M14 40L21 40M14 40L14 49M21 40L21 49M43 40L50 40M43 40L43 49M43 40L36.6 32.9M43 40L34.4 43.5M50 40L50 49M14 49L21 49M43 49L50 49M43 49L38.4 50.7M24.6 11.3L28.6 18.5M28.6 18.5L32.6 25.7M26.4 29.1L32.6 25.7M26.4 29.1L30.4 36.3M32.6 25.7L36.6 32.9M30.4 36.3L36.6 32.9M30.4 36.3L34.4 43.5M34.4 43.5L38.4 50.7" stroke="#c6f432" strokeOpacity=".8" strokeWidth="1.1" strokeLinecap="round" fill="none"/><g fill="#c6f432" fillOpacity=".55"><circle cx="7" cy="31" r="1.3"/><circle cx="57" cy="31" r="1.3"/><circle cx="32" cy="6" r="1.3"/><circle cx="32" cy="58" r="1.3"/></g><g fill="#c6f432"><circle cx="14" cy="13" r="2.3"/><circle cx="21" cy="13" r="2.3"/><circle cx="43" cy="13" r="1.7"/><circle cx="50" cy="13" r="2.3"/><circle cx="14" cy="22" r="1.7"/><circle cx="21" cy="22" r="1.7"/><circle cx="43" cy="22" r="1.7"/><circle cx="50" cy="22" r="1.7"/><circle cx="14" cy="31" r="1.7"/><circle cx="21" cy="31" r="1.7"/><circle cx="43" cy="31" r="1.7"/><circle cx="50" cy="31" r="1.7"/><circle cx="14" cy="40" r="1.7"/><circle cx="21" cy="40" r="1.7"/><circle cx="43" cy="40" r="1.7"/><circle cx="50" cy="40" r="1.7"/><circle cx="14" cy="49" r="2.3"/><circle cx="21" cy="49" r="1.7"/><circle cx="43" cy="49" r="2.3"/><circle cx="50" cy="49" r="2.3"/><circle cx="24.6" cy="11.3" r="1.7"/><circle cx="28.6" cy="18.5" r="1.7"/><circle cx="26.4" cy="29.1" r="1.7"/><circle cx="32.6" cy="25.7" r="1.7"/><circle cx="30.4" cy="36.3" r="1.7"/><circle cx="36.6" cy="32.9" r="1.7"/><circle cx="34.4" cy="43.5" r="1.7"/><circle cx="38.4" cy="50.7" r="1.7"/></g>
      </svg>
    </span>
  );
}
