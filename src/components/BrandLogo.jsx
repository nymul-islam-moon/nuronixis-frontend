import { useId } from "react";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/**
 * The Nuronixis logo, drawn in code: a manta ray made of a neural network, with an "N" in its
 * body. Inline SVG: sharp at every size, no image file. The colour follows the text colour
 * (brand blue, lighter in dark mode) unless the caller passes its own `text-*` class. Callers pass
 * size via className (e.g. "h-10 w-12"). The same drawing is public/favicon.svg (tab icon).
 */
export default function BrandLogo({ className = "h-10 w-12", alt = APP_NAME }) {
  const uid = useId().replace(/:/g, "");   // own mask ids per copy: a hidden copy cannot break the others
  const grad = `nxr${uid}`;
  const mask = `nxm${uid}`;
  const color = /\btext-/.test(className) ? "" : "text-[#4a5ff5] dark:text-[#8493ff]";
  return (
    <span role="img" aria-label={alt} className={`${className} ${color} inline-flex shrink-0 items-center justify-center`}>
      <svg viewBox="30 140 940 720" className="h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id={grad} cx="500" cy="440" r="190" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#555" />
            <stop offset=".55" stopColor="#bbb" />
            <stop offset="1" stopColor="#fff" />
          </radialGradient>
          <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
            <rect width="1000" height="1000" fill={`url(#${grad})`} />
          </mask>
        </defs>
        <g mask={`url(#${mask})`} stroke="currentColor" strokeWidth="11" strokeLinecap="round" fill="currentColor">
          <line x1="466" y1="166" x2="450" y2="222"/><line x1="534" y1="166" x2="550" y2="222"/><line x1="450" y1="222" x2="390" y2="252"/><line x1="450" y1="222" x2="500" y2="254"/><line x1="550" y1="222" x2="610" y2="252"/><line x1="550" y1="222" x2="500" y2="254"/><line x1="390" y1="252" x2="284" y2="310"/><line x1="390" y1="252" x2="344" y2="388"/><line x1="390" y1="252" x2="440" y2="318"/><line x1="390" y1="252" x2="500" y2="254"/><line x1="610" y1="252" x2="716" y2="310"/><line x1="610" y1="252" x2="656" y2="388"/><line x1="610" y1="252" x2="560" y2="318"/><line x1="610" y1="252" x2="500" y2="254"/><line x1="284" y1="310" x2="126" y2="388"/><line x1="284" y1="310" x2="230" y2="388"/><line x1="284" y1="310" x2="284" y2="506"/><line x1="284" y1="310" x2="344" y2="388"/><line x1="716" y1="310" x2="874" y2="388"/><line x1="716" y1="310" x2="770" y2="388"/><line x1="716" y1="310" x2="716" y2="506"/><line x1="716" y1="310" x2="656" y2="388"/><line x1="126" y1="388" x2="230" y2="388"/><line x1="126" y1="388" x2="48" y2="476"/><line x1="874" y1="388" x2="770" y2="388"/><line x1="874" y1="388" x2="952" y2="476"/><line x1="230" y1="388" x2="156" y2="466"/><line x1="230" y1="388" x2="284" y2="506"/><line x1="770" y1="388" x2="844" y2="466"/><line x1="770" y1="388" x2="716" y2="506"/><line x1="48" y1="476" x2="156" y2="466"/><line x1="952" y1="476" x2="844" y2="466"/><line x1="156" y1="466" x2="284" y2="506"/><line x1="844" y1="466" x2="716" y2="506"/><line x1="284" y1="506" x2="344" y2="388"/><line x1="284" y1="506" x2="390" y2="572"/><line x1="716" y1="506" x2="656" y2="388"/><line x1="716" y1="506" x2="610" y2="572"/><line x1="390" y1="572" x2="466" y2="682"/><line x1="390" y1="572" x2="500" y2="544"/><line x1="610" y1="572" x2="534" y2="682"/><line x1="610" y1="572" x2="500" y2="544"/><line x1="466" y1="682" x2="534" y2="682"/><line x1="466" y1="682" x2="508" y2="770"/><line x1="534" y1="682" x2="508" y2="770"/><line x1="534" y1="682" x2="560" y2="770"/><line x1="508" y1="770" x2="560" y2="770"/><line x1="508" y1="770" x2="608" y2="838"/><line x1="560" y1="770" x2="608" y2="812"/><line x1="608" y1="812" x2="608" y2="838"/><line x1="608" y1="812" x2="716" y2="768"/><line x1="608" y1="838" x2="716" y2="768"/><line x1="500" y1="254" x2="440" y2="318"/><line x1="500" y1="254" x2="560" y2="318"/><circle cx="466" cy="166" r="16"/><circle cx="534" cy="166" r="16"/><circle cx="450" cy="222" r="10"/><circle cx="550" cy="222" r="10"/><circle cx="390" cy="252" r="13"/><circle cx="610" cy="252" r="13"/><circle cx="284" cy="310" r="15"/><circle cx="716" cy="310" r="15"/><circle cx="126" cy="388" r="15"/><circle cx="874" cy="388" r="15"/><circle cx="230" cy="388" r="9"/><circle cx="770" cy="388" r="9"/><circle cx="48" cy="476" r="15"/><circle cx="952" cy="476" r="15"/><circle cx="156" cy="466" r="12"/><circle cx="844" cy="466" r="12"/><circle cx="284" cy="506" r="15"/><circle cx="716" cy="506" r="15"/><circle cx="344" cy="388" r="10"/><circle cx="656" cy="388" r="10"/><circle cx="440" cy="318" r="8"/><circle cx="560" cy="318" r="8"/><circle cx="390" cy="572" r="13"/><circle cx="610" cy="572" r="13"/><circle cx="466" cy="682" r="13"/><circle cx="534" cy="682" r="13"/><circle cx="508" cy="770" r="9"/><circle cx="492" cy="770" r="9"/><circle cx="500" cy="254" r="13"/><circle cx="500" cy="544" r="8"/><circle cx="560" cy="770" r="9"/><circle cx="608" cy="812" r="8"/><circle cx="608" cy="838" r="8"/><circle cx="716" cy="768" r="16"/>
        </g>
        <path d="M408 480V316L592 488V316" fill="none" stroke="currentColor" strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M421 462L492 580L433 505Z" fill="currentColor" />
      </svg>
    </span>
  );
}
