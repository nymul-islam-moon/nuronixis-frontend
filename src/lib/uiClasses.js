// Tailwind class strings shared by many screens, so a style change is made in one place.
export const card = "rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60";

// Colour of a short status message line ("success" | "error" | "warning" | anything else is info).
export const msgClass = (type) =>
  type === "success" ? "text-emerald-600 dark:text-emerald-400"
  : type === "error" ? "text-rose-600 dark:text-rose-400"
  : type === "warning" ? "text-amber-600 dark:text-amber-400"
  : "text-blue-600 dark:text-blue-400";
