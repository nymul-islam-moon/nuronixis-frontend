import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SOURCES, notificationsKey, useNotificationActions } from "./useNotifications";
import { useAuthGuard } from "./useAuthGuard";

const PAGE_SIZE = 20;

// The Notifications page: filters, paging, selection, the details view and the actions.
export function useNotificationsPage(role) {
  const api = SOURCES[role];
  const [filters, setFilters] = useState({ status: "all", category: "", severity: "", unread: false });
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");                    // the search actually sent, 300 ms after typing stops
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(() => new Set());
  const [openItem, setOpenItem] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { const t = setTimeout(() => setQ(search.trim()), 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => { setOffset(0); setSelected(new Set()); }, [filters, q]);

  const params = { ...filters, q, offset, limit: PAGE_SIZE };
  const list = useQuery({
    queryKey: [...notificationsKey(role), "page", params],
    queryFn: () => api.list(params),
    placeholderData: keepPreviousData,
  });
  useAuthGuard(list.error);
  const actions = useNotificationActions(role);
  const items = list.data?.items || [];
  const total = list.data?.total || 0;

  const run = async (fn) => {
    setError(null);
    try { await fn(); } catch (e) { setError(e.message); }
  };
  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allOnPage = items.length > 0 && items.every((i) => selected.has(i.id));
  const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(items.map((i) => i.id)));

  return {
    role, items, total, unread: list.data?.unread || 0, loading: list.isLoading, loadError: list.error?.message, error,
    filters, setFilter: (k, v) => setFilters((f) => ({ ...f, [k]: v })), search, setSearch,
    offset, pageSize: PAGE_SIZE, setOffset,
    selected, toggle, allOnPage, toggleAll,
    openItem, busy: actions.busy, isBusy: actions.isBusy, isDeleting: actions.isDeleting,
    selectionBusy: [...selected].some(actions.isBusy),
    open: (n) => { setOpenItem(n); if (!n.read) run(() => actions.markRead([n.id])); },
    close: () => setOpenItem(null),
    markSelectedRead: () => run(async () => { await actions.markRead([...selected]); setSelected(new Set()); }),
    deleteSelected: () => run(async () => { await actions.removeMany([...selected]); setSelected(new Set()); }),
    markAllRead: () => run(() => actions.markAllRead()),
    clearAll: () => run(async () => { await actions.clear(); setSelected(new Set()); }),
    remove: (id) => run(async () => { await actions.remove(id); setOpenItem(null); }),
  };
}
