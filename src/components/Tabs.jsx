import { useEffect, useRef } from "react";

// Tabs and filter pills. One look everywhere (see .tabs / .tab in index.css); on a phone the row scrolls sideways
// instead of wrapping. items: [{ key, label, count? }].

export default function Tabs({ items, value, onChange, testIdPrefix, className = "" }) {
  const bar = useRef(null);
  useEffect(() => {      // a phone shows part of the row: bring the chosen tab into view
    bar.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [value]);
  return (
    <div ref={bar} className={`tabs ${className}`} role="tablist">
      {items.map((t) => (
        <button key={String(t.key)} type="button" role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className="tab" data-testid={testIdPrefix ? `${testIdPrefix}-${t.key || "all"}` : undefined}>
          {t.label}
          {t.count != null && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
