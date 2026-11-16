import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BASE } from "../api/core";
import {
  clearAdminNotifications, clearManagerNotifications, deleteAdminNotification, deleteManagerNotification,
  fetchAdminNotifications, fetchManagerNotifications, issueManagerNotificationsTicket, issueNotificationsTicket,
} from "../api";

// One bell, two owners: the super admin's (new requests) and a manager's (approved / rejected).
const SOURCES = {
  admin: { path: "/api/admin/notifications", list: fetchAdminNotifications, remove: deleteAdminNotification, clear: clearAdminNotifications, ticket: issueNotificationsTicket },
  manager: { path: "/api/manager/notifications", list: fetchManagerNotifications, remove: deleteManagerNotification, clear: clearManagerNotifications, ticket: issueManagerNotificationsTicket },
};
// What a panel shows that a notification is about. When the bell changes (a stream message, or the 30 s refresh
// that backs it up) these are re-read too, so a request never keeps showing "pending" after it was decided.
const DATA_KEYS = {
  admin: [["admin-manager-requests"]],
  manager: [["manager-requests"], ["manager-pages"], ["manager-page"]],
};
const POLL_MS = 30_000;          // fallback while the live stream is down
const RETRY_MIN_MS = 3_000;
const RETRY_MAX_MS = 30_000;

// role: "admin" | "manager" | null (no bell data, e.g. a Page owner).
// The stream only says "changed"; the list is always re-read, so a missed message never leaves it wrong.
export function useNotifications(role) {
  const src = SOURCES[role];
  const enabled = !!src;
  const key = ["notifications", role];
  const qc = useQueryClient();
  const list = useQuery({ queryKey: key, queryFn: () => src.list(), enabled, refetchInterval: POLL_MS });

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
        const { ticket } = await src.ticket();                   // one-time: EventSource cannot send a header
        if (stopped) return;
        source = new EventSource(`${BASE}${src.path}/stream?ticket=${encodeURIComponent(ticket)}`);
        source.onopen = () => { delay = RETRY_MIN_MS; qc.invalidateQueries({ queryKey: ["notifications", role] }); };
        source.onmessage = () => qc.invalidateQueries({ queryKey: ["notifications", role] });
        source.onerror = () => { source?.close(); source = null; retry(); };   // the ticket is spent: always a new one
      } catch {
        retry();
      }
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); source?.close(); };
  }, [enabled, role, src, qc]);

  const items = list.data?.items || [];
  const signature = items.map((n) => n.id).join(",");
  const lastSignature = useRef(null);
  useEffect(() => {
    if (!enabled || list.data === undefined) return;
    if (lastSignature.current !== null && lastSignature.current !== signature) {
      (DATA_KEYS[role] || []).forEach((k) => qc.invalidateQueries({ queryKey: k }));
    }
    lastSignature.current = signature;
  }, [enabled, role, signature, list.data, qc]);

  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const remove = useMutation({ mutationFn: (id) => src.remove(id), onSuccess: refresh });
  const clear = useMutation({ mutationFn: () => src.clear(), onSuccess: refresh });
  return { items, count: items.length, loading: list.isLoading, remove: (id) => remove.mutate(id), clear: () => clear.mutate(), busy: remove.isPending || clear.isPending };
}
