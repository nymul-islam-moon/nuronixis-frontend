import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useDarkMode } from "../context/DarkModeContext";

// N68 — Cloudflare Turnstile "I'm human" check for the login pages.
// Renders nothing when VITE_TURNSTILE_SITE_KEY is not set (local development).
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptPromise = null;
function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve(window.turnstile);
      s.onerror = () => { scriptPromise = null; reject(new Error("Turnstile failed to load")); };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

/** onToken(token | null). Use ref.reset() after every login attempt — tokens are single-use. */
const Turnstile = forwardRef(function Turnstile({ onToken, action = "login" }, ref) {
  const box = useRef(null);
  const widget = useRef(null);
  const [failed, setFailed] = useState(false);
  const { dark: isDark } = useDarkMode() || {};

  useImperativeHandle(ref, () => ({
    reset() {
      onToken(null);
      if (window.turnstile && widget.current !== null) window.turnstile.reset(widget.current);
    },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return undefined;
    let cancelled = false;
    loadScript().then((ts) => {
      if (cancelled || !box.current) return;
      widget.current = ts.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action,
        theme: isDark ? "dark" : "light",
        callback: (token) => onToken(token),
        "expired-callback": () => onToken(null),
        "error-callback": () => onToken(null),
      });
    }).catch(() => { onToken(null); if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      if (window.turnstile && widget.current !== null) window.turnstile.remove(widget.current);
      widget.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDark]);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div>
      <div ref={box} data-testid="turnstile" className="flex justify-center min-h-[65px]" />
      {failed && (
        <p className="mt-1 text-center text-xs font-bold text-rose-600 dark:text-rose-400">
          The human check could not load. Check your connection or ad blocker, then reload the page.
        </p>
      )}
    </div>
  );
});

export default Turnstile;
