import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BASE } from "../api/core";
import { adminNotifications, managerNotifications, pageNotifications } from "../api";

// The super admin's, each manager's and each Page owner's notifications.
export const SOURCES = { admin: adminNotifications, manager: managerNotifications, page: pageNotifications };

// What a panel shows that a notification is about. When the bell changes (a stream message, or the 30 s refresh
// that backs it up) these are re-read too, so a request never keeps showing "pending" after it was decided.
const DATA_KEYS = {
  admin: [["list", "admin-manager-requests"], ["list", "admin-deletion-requests"]],
  manager: [["list", "manager-requests"], ["list", "manager-pages"], ["manager-page"]],
  page: [["page-orders"], ["list", "page-products"], ["list", "page-orders"], ["list", "page-uploads"], ["page-uploads"], ["page-subscription"], ["page-subscription-alerts"],
    ["page-account"], ["page-handoffs"], ["page-delete-request"]],
};
const POLL_MS = 30_000;          // fallback while the live stream is down
const RETRY_MIN_MS = 3_000;
const RETRY_MAX_MS = 30_000;

export const notificationsKey = (role) => ["notifications", role];

// The live connection + the bell (unread count and the newest few). role: "admin" | "manager" | "page" | null.
// The stream only says "changed": everything under ["notifications", role] is re-read, the bell and the page.
export function useNotifications(role) {
  const api = SOURCES[role];
  const enabled = !!api;
  const qc = useQueryClient();
  const summary = useQuery({ queryKey: [...notificationsKey(role), "summary"], queryFn: () => api.summary(), enabled, refetchInterval: POLL_MS });

  useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") return undefined;
    let source = null;
    let timer = null;
    let delay = RETRY_MIN_MS;
    let stopped = false;
    const refresh = () => qc.invalidateQueries({ queryKey: notificationsKey(role) });

    const retry = () => {
      if (stopped) return;
      timer = setTimeout(connect, delay);
      delay = Math.min(delay * 2, RETRY_MAX_MS);
    };
    async function connect() {
      try {
        const { ticket } = await api.ticket();                  // one-time: EventSource cannot send a header
        if (stopped) return;
        source = new EventSource(`${BASE}${api.path}/stream?ticket=${encodeURIComponent(ticket)}`);
        source.onopen = () => { delay = RETRY_MIN_MS; refresh(); };
        source.onmessage = refresh;
        source.onerror = () => { source?.close(); source = null; retry(); };   // the ticket is spent: always a new one
      } catch {
        retry();
      }
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); source?.close(); };
  }, [enabled, role, api, qc]);

  const items = summary.data?.items || [];
  const signature = items.map((n) => `${n.id}:${n.updated_at}`).join(",");
  const lastSignature = useRef(null);
  useEffect(() => {
    if (!enabled || summary.data === undefined) return;
    if (lastSignature.current !== null && lastSignature.current !== signature) {
      (DATA_KEYS[role] || []).forEach((k) => qc.invalidateQueries({ queryKey: k }));
    }
    lastSignature.current = signature;
  }, [enabled, role, signature, summary.data, qc]);

  const actions = useNotificationActions(role);
  return { items, unread: summary.data?.unread || 0, loading: summary.isLoading, ...actions };
}

// Read / delete / clear for one role; every change re-reads the bell and the page.
// `busy` is only for the whole-list actions (Mark all read, Clear all, bulk delete); an action on one item only
// marks that item busy (`isBusy(id)` / `isDeleting(id)`), so the other items' buttons stay usable.
export function useNotificationActions(role) {
  const api = SOURCES[role];
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: notificationsKey(role) });
  const read = useMutation({ mutationFn: (ids) => api.markRead(ids), onSuccess: refresh });
  const readAll = useMutation({ mutationFn: () => api.markRead("all"), onSuccess: refresh });
  const delMany = useMutation({ mutationFn: (ids) => api.deleteMany(ids), onSuccess: refresh });
  const delOne = useMutation({ mutationFn: (id) => api.deleteOne(id), onSuccess: refresh });
  const clear = useMutation({ mutationFn: () => api.clear(), onSuccess: refresh });
  const [pending, setPending] = useState({});          // id -> "read" | "delete"

  const track = (ids, what, promise) => {
    setPending((p) => { const n = { ...p }; ids.forEach((id) => { n[id] = what; }); return n; });
    return promise.finally(() => setPending((p) => { const n = { ...p }; ids.forEach((id) => { delete n[id]; }); return n; }));
  };
  return {
    markRead: (ids) => track(ids, "read", read.mutateAsync(ids)),
    markAllRead: () => readAll.mutateAsync(),
    removeMany: (ids) => track(ids, "delete", delMany.mutateAsync(ids)),
    remove: (id) => track([id], "delete", delOne.mutateAsync(id)),
    clear: () => clear.mutateAsync(),
    busy: readAll.isPending || delMany.isPending || clear.isPending,
    isBusy: (id) => id in pending,
    isDeleting: (id) => pending[id] === "delete",
  };
}

// Which notifications the signed-in user has: "admin" | "manager" | "page" | null.
export function currentNotificationRole() {
  const isManager = !!localStorage.getItem("admin_token") && localStorage.getItem("admin_role") === "manager";
  const isAdmin = !!localStorage.getItem("admin_token") && !isManager;
  const isPageOwner = !!localStorage.getItem("page_token");
  return isAdmin ? "admin" : isManager ? "manager" : isPageOwner ? "page" : null;
}

// How many notifications are active (unread and still open). Reads the same cached query as the bell, so it
// costs no extra request and opens no second live connection.
export function useActiveNotifications(role) {
  const api = SOURCES[role];
  const q = useQuery({
    queryKey: [...notificationsKey(role), "summary"], queryFn: () => api.summary(),
    enabled: !!api, refetchInterval: POLL_MS,
  });
  return q.data?.unread ?? 0;
}
