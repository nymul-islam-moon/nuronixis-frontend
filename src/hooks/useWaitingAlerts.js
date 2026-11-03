import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchHandoffs } from "../api";

// A short two-tone beep, made in the browser (no sound file).
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.15);
    });
  } catch { /* no audio: the badge still shows */ }
}

// Customers waiting for an expert, refreshed every 20 seconds while a page-owner screen is open.
// When someone new starts waiting: a beep and (if allowed) a browser notification.
export function useWaitingAlerts(enabled = true) {
  const q = useQuery({ queryKey: ["page-handoffs"], queryFn: fetchHandoffs, refetchInterval: 20_000, enabled });
  const seen = useRef(null);

  useEffect(() => {
    const items = q.data?.items;
    if (!items) return;
    const ids = new Set(items.map((i) => i.id));
    if (seen.current !== null) {
      const fresh = items.filter((i) => !seen.current.has(i.id));
      if (fresh.length) {
        beep();
        try {
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("A customer is waiting for you", { body: fresh[0].last_message || "Open the panel to reply." });
          }
        } catch { /* ignore */ }
      }
    }
    seen.current = ids;
  }, [q.data]);

  return { items: q.data?.items || [], count: q.data?.count || 0, isLoading: q.isLoading, error: q.error };
}
