import { useEffect } from "react";
import { useBranding } from "../hooks/useBranding";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/**
 * The site logo from Admin → Settings → Branding. Callers pass size and
 * rounding via className (e.g. "w-10 h-10 rounded-full"). The image is never
 * cropped (object-contain). Until a logo is uploaded, the first letter of the
 * app name is shown on the brand gradient in the same box.
 */
export default function BrandLogo({ className = "w-10 h-10 rounded-full", alt = APP_NAME }) {
  const { logoUrl } = useBranding();
  if (logoUrl) {
    return <img src={logoUrl} alt={alt} className={`${className} object-contain bg-white`} />;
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

/** Points the browser tab icon at the uploaded logo. Renders nothing. */
export function BrandFavicon() {
  const { logoUrl } = useBranding();
  useEffect(() => {
    if (!logoUrl) return;
    for (const rel of ["icon", "apple-touch-icon"]) {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement("link");
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = logoUrl;
    }
  }, [logoUrl]);
  return null;
}
