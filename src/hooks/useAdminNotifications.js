import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BASE } from "../api/core";
import { clearAdminNotifications, deleteAdminNotification, fetchAdminNotifications, issueNotificationsTicket } from "../api";

const KEY = ["admin-notifications"];
const POLL_MS = 30_000;          // fallback while the live stream is down
const RETRY_MIN_MS = 3_000;
const RETRY_MAX_MS = 30_000;

// The super admin's Notifications bell: the list, Delete / Clear all, and the live stream.
// The stream only says "changed"; the list is always re-read, so a missed message never leaves it wrong.
export function useAdminNotifications(enabled) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: KEY, queryFn: fetchAdminNotifications, enabled, refetchInterval: POLL_MS });

  useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") return undefined;
    let source = null;
    let timer = null;
    let delay = RETRY_MIN_MS;
    let stopped = false;

    const retry = () => {
      if (stopped) return;
      timer = setTimeout(connect, delay);
      delay = Math.min(delay * 2, RETRY_MAX_MS);
    };
    async function connect() {
      try {
        const { ticket } = await issueNotificationsTicket();     // one-time: EventSource cannot send a header
        if (stopped) return;
        source = new EventSource(`${BASE}/api/admin/notifications/stream?ticket=${encodeURIComponent(ticket)}`);
        source.onopen = () => { delay = RETRY_MIN_MS; qc.invalidateQueries({ queryKey: KEY }); };
        source.onmessage = () => qc.invalidateQueries({ queryKey: KEY });
        source.onerror = () => { source?.close(); source = null; retry(); };   // the ticket is spent: always a new one
      } catch {
        retry();
      }
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); source?.close(); };
  }, [enabled, qc]);

  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const remove = useMutation({ mutationFn: deleteAdminNotification, onSuccess: refresh });
  const clear = useMutation({ mutationFn: clearAdminNotifications, onSuccess: refresh });
  const items = list.data?.items || [];
  return { items, count: items.length, loading: list.isLoading, remove: (id) => remove.mutate(id), clear: () => clear.mutate(), busy: remove.isPending || clear.isPending };
}
