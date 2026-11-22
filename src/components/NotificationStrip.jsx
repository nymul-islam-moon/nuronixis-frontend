import { Link } from "react-router-dom";
import { currentNotificationRole, useActiveNotifications } from "../hooks/useNotifications";
import { pageFor } from "./notifications/meta";

// The notification line at the top of every panel: how many are active now, or that there are none.
export default function NotificationStrip() {
  const role = currentNotificationRole();
  const active = useActiveNotifications(role);
  if (!role) return null;
  const has = active > 0;
  return (
    <div data-testid="notification-strip" data-active={active}
      className={`mb-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-sm font-semibold
        ${has
          ? "border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-200"
          : "border-slate-200 bg-white/70 text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"}`}>
      <span className="flex items-center gap-2.5">
        <span className={`h-2 w-2 rounded-full ${has ? "bg-orange-500 animate-pulse" : "bg-emerald-500"}`} />
        {has
          ? <span data-testid="notification-strip-text">{active} active notification{active === 1 ? "" : "s"}</span>
          : <span data-testid="notification-strip-text">No active notifications</span>}
      </span>
      {has && (
        <Link to={pageFor(role)} className="rounded-lg px-2.5 py-1 text-xs font-bold text-orange-700 hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-orange-500/20">
          View
        </Link>
      )}
    </div>
  );
}
