import { useState, useEffect, useRef } from "react";

// Row actions menu. The dropdown is position:fixed (placed from the button's
// rect) so it is never clipped by a table's overflow container, and flips
// upward when there's no room below.
export default function KebabMenu({ items }) {
  const [pos, setPos] = useState(null); // { top, right } when open
  const ref = useRef(null);
  const btnRef = useRef(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    function close(e) {
      if (ref.current && !ref.current.contains(e.target)) setPos(null);
    }
    function dismiss() { setPos(null); }
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [open]);

  function toggle() {
    if (open) { setPos(null); return; }
    const r = btnRef.current.getBoundingClientRect();
    const rows = items.filter((it) => it !== "divider").length;
    const menuH = rows * 36 + 16;
    const below = window.innerHeight - r.bottom >= menuH;
    setPos({
      top: below ? r.bottom + 4 : Math.max(8, r.top - menuH - 4),
      right: window.innerWidth - r.right,
    });
  }

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        ref={btnRef}
        onClick={toggle}
        className="flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-200 dark:hover:bg-white/5 transition-colors"
        title="Actions"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="5" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="12" cy="19" r="1.5" />
        </svg>
      </button>

      {open && (
        <div style={{ top: pos.top, right: pos.right }} className="fixed z-50 w-44 rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900 shadow-lg py-1 overflow-hidden">
          {items.map((item, i) =>
            item === "divider" ? (
              <div key={i} className="my-1 border-t border-gray-100 dark:border-gray-800" />
            ) : (
              <button
                key={item.label}
                onClick={() => { setPos(null); item.onClick(); }}
                disabled={item.disabled}
                title={item.title}
                className={`w-full px-4 py-2 text-left text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                  ${item.danger
                    ? "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                  }`}
              >
                {item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
