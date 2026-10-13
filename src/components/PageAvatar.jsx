import { useEffect, useState } from "react";
import BrandLogo from "./BrandLogo";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

/** Absolute URL for the relative path the API returns (e.g. /media/page-photos/x.jpg). */
export const pageAvatarSrc = (url) => (url ? (/^https?:\/\//.test(url) ? url : `${BASE}${url}`) : null);

/**
 * A page's Facebook profile photo (copied to our storage when the page was
 * connected). Falls back to the first letter of the page name on the brand
 * gradient, and to the site logo when there is no name either. A photo that
 * fails to load drops to the same fallback. Size and rounding come from
 * className, e.g. "w-11 h-11 rounded-full".
 */
export default function PageAvatar({ name, url, className = "w-10 h-10 rounded-full", textClass = "text-base" }) {
  const src = pageAvatarSrc(url);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (src && !failed) {
    return (
      <img src={src} alt={name || "Page"} onError={() => setFailed(true)}
        className={`${className} shrink-0 object-cover bg-slate-100 dark:bg-slate-800`} />
    );
  }
  const letter = (name || "").trim().charAt(0).toUpperCase();
  if (!letter) return <BrandLogo className={className} />;
  return (
    <span role="img" aria-label={name}
      className={`${className} ${textClass} inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-500 to-indigo-600 font-black text-white`}>
      {letter}
    </span>
  );
}
