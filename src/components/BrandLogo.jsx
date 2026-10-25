const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/**
 * The Nuronixis logo, drawn in code: a lime tile holding a chat bubble with a neural "N"
 * (four connected nodes). It is inline SVG, so it stays sharp at every size and needs no image
 * file. Callers pass size and rounding via className (e.g. "w-10 h-10 rounded-xl"). The same
 * drawing is public/favicon.svg, used as the browser tab icon.
 */
export default function BrandLogo({ className = "w-10 h-10 rounded-xl", alt = APP_NAME }) {
  return (
    <span role="img" aria-label={alt} className={`${className} inline-flex shrink-0 overflow-hidden`}>
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <rect width="64" height="64" fill="#c6f432" />
        <path d="M14 8h36a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8H30L17 57V46h-3a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8Z" fill="#0e1116" />
        <path d="M19 36V18l26 18V18" fill="none" stroke="#c6f432" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <g fill="#fff">
          <circle cx="19" cy="36" r="3.4" />
          <circle cx="19" cy="18" r="3.4" />
          <circle cx="45" cy="36" r="3.4" />
          <circle cx="45" cy="18" r="3.4" />
        </g>
      </svg>
    </span>
  );
}
