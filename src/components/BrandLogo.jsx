import { useState } from "react";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/**
 * The site logo: the static file public/logo.jpeg (served as /logo.jpeg). Callers pass size and
 * rounding via className (e.g. "w-10 h-10 rounded-full"). The image is never cropped
 * (object-contain). While the file is missing, the first letter of the app name is shown on the
 * brand gradient in the same box.
 */
export default function BrandLogo({ className = "w-10 h-10 rounded-full", alt = APP_NAME }) {
  const [missing, setMissing] = useState(false);
  if (!missing) {
    return <img src="/logo.jpeg" alt={alt} onError={() => setMissing(true)} className={`${className} object-contain bg-white`} />;
  }
  return (
    <span role="img" aria-label={alt}
      className={`${className} inline-flex shrink-0 overflow-hidden bg-gradient-to-br from-brand-500 to-indigo-600`}>
      <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
        <text x="50" y="54" textAnchor="middle" dominantBaseline="middle" fontSize="52"
          fontWeight="900" fill="white" fontFamily="inherit">{APP_NAME.charAt(0).toUpperCase()}</text>
      </svg>
    </span>
  );
}
