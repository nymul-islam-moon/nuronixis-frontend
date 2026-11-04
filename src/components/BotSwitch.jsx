import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { fetchBotStatus, setBotPaused } from "../api";

// The page owner's own switch for the bot (the admin's switch is separate). Always visible on the dashboard.
export default function BotSwitch() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["page-bot"], queryFn: fetchBotStatus, refetchInterval: 60_000 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const s = q.data;
  if (!s) return null;

  const blocked = !s.admin_enabled;        // off from the admin side (no subscription, or switched off by the admin)
  const running = s.active;

  async function flip() {
    setBusy(true); setError(null);
    try {
      qc.setQueryData(["page-bot"], await setBotPaused(!s.paused));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`rounded-3xl border p-5 ${running ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20"
      : "border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20"}`} data-testid="bot-switch">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
            <span className={`h-2.5 w-2.5 rounded-full ${running ? "bg-emerald-500" : "bg-amber-500"}`} />
            {blocked ? "Bot is off" : s.paused ? "Bot is paused" : "Bot is answering your customers"}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {blocked
              ? "It was switched off from the admin side or your subscription is not active. Contact support to turn it on."
              : s.paused
                ? "Customers get one short \"please wait\" message every 6 hours. Checkout still works. You answer in your Facebook inbox."
                : "Pause it for a holiday or if something goes wrong. You can resume any time."}
          </p>
          {error && <p className="mt-1 text-xs font-bold text-rose-600">{error}</p>}
        </div>
        <button type="button" onClick={flip} disabled={busy || blocked} data-testid="bot-switch-button"
          className={`h-10 shrink-0 rounded-xl px-5 text-sm font-extrabold text-white disabled:opacity-50 ${s.paused ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"}`}>
          {busy ? "…" : s.paused ? "Resume bot" : "Pause bot"}
        </button>
      </div>
    </div>
  );
}
