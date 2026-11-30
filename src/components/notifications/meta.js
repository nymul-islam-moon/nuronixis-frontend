// How notifications look: one colour per category (the tag) and per severity (the dot). Full class strings so
// Tailwind keeps them.
export const CATEGORIES = [
  { key: "requests", label: "Requests", tag: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300" },
  { key: "meta", label: "Meta", tag: "bg-sky-100 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300" },
  { key: "subscription", label: "Subscription", tag: "bg-violet-100 text-violet-800 dark:bg-violet-500/10 dark:text-violet-300" },
  { key: "ai", label: "AI API", tag: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/10 dark:text-fuchsia-300" },
  { key: "products", label: "Products", tag: "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" },
  { key: "orders", label: "Orders", tag: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300" },
  { key: "system", label: "System", tag: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200" },
];
const BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
export const tagClass = (category) => (BY_KEY[category] || BY_KEY.system).tag;

export const SEVERITIES = [
  { key: "critical", label: "Critical", dot: "bg-rose-500" },
  { key: "warning", label: "Warning", dot: "bg-amber-500" },
  { key: "info", label: "Info", dot: "bg-sky-500" },
];
const SEV = Object.fromEntries(SEVERITIES.map((s) => [s.key, s]));
export const dotClass = (severity) => (SEV[severity] || SEV.info).dot;
export const severityLabel = (severity) => (SEV[severity] || SEV.info).label;

export const pageFor = (role) => ({ manager: "/console/notifications", page: "/shop/notifications" }[role] || "/console/notifications");

// The kinds each account can receive (the filter chips show only these).
const ROLE_CATEGORIES = {
  admin: ["requests", "meta", "subscription", "ai", "products", "system"],
  manager: ["requests", "meta", "subscription"],
  page: ["orders", "products", "subscription", "requests"],
};
export const categoriesFor = (role) => CATEGORIES.filter((c) => (ROLE_CATEGORIES[role] || ROLE_CATEGORIES.admin).includes(c.key));

// One notification as plain text, in the order the details panel shows it, ready to paste into a message.
export function notificationText(n, fmtDate) {
  const facts = Object.entries(n.details || {}).filter(([, v]) => v !== null && v !== "");
  const lines = [
    n.label,
    `${severityLabel(n.severity)} · ${n.category}`,
    n.title,
    n.body,
    n.page_name && `Page: ${n.page_name}`,
    ...facts.map(([k, v]) => `${k}: ${v}`),
    `First seen: ${fmtDate(n.created_at)}`,
    `Last seen: ${fmtDate(n.updated_at)}`,
    n.occurrences > 1 && `Times: ${n.occurrences}`,
    n.resolved && `Resolved: ${fmtDate(n.resolved_at)}`,
  ];
  return lines.filter(Boolean).join("\n");
}
