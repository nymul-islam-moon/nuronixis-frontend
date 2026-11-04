import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { fetchBotStatus, setBotOff } from "../api";

// The bot's status for the page owner, always visible on the dashboard. The admin, the manager and the owner each
// have their own off entry; the lowest level is shown. The owner can only remove their own entry.
export default function BotStatusCard() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["page-bot"], queryFn: fetchBotStatus, refetchInterval: 60_000 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const s = q.data;
  if (!s) return null;

  const offByOwner = s.off_by.includes("page");
  const offByOthers = s.off_by.length > 0 && !offByOwner;
  const offByAnyone = s.off_by.length > 0;
  // off with nobody's entry: the plan is not active or Facebook is not connected
  const notActive = !s.active && !offByAnyone;

  async function flip() {
    setBusy(true); setError(null);
    try {
      qc.setQueryData(["page-bot"], await setBotOff(!offByOwner));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`rounded-3xl border p-5 ${s.active ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20"
      : "border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20"}`} data-testid="bot-status">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
            <span className={`h-2.5 w-2.5 rounded-full ${s.active ? "bg-emerald-500" : "bg-amber-500"}`} />
            {s.active ? "Bot is answering your customers" : notActive ? "Bot is not active" : "Bot is off"}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300" data-testid="bot-message">
            {s.active
              ? "Turn it off if you want to answer your customers yourself."
              : notActive
                ? "Your plan is not active or Facebook is not connected."
                : `${s.message} While it is off nobody is answered automatically; you reply in your Facebook inbox.`}
          </p>
          {error && <p className="mt-1 text-xs font-bold text-rose-600">{error}</p>}
        </div>
        {!offByOthers && !notActive && (
          <button type="button" onClick={flip} disabled={busy} data-testid="bot-status-button"
            className={`h-10 shrink-0 rounded-xl px-5 text-sm font-extrabold text-white disabled:opacity-50 ${offByOwner ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"}`}>
            {busy ? "…" : offByOwner ? "Turn bot on" : "Turn bot off"}
          </button>
        )}
      </div>
    </div>
  );
}
