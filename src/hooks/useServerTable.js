import { useCallback, useEffect, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { QK } from "../lib/queryKeys";
import {
  SEARCH_DELAY_MS, applyPatch, buildListParams, isNarrowed, nextSort, readTableState, totalPages,
  writeTableState,
} from "../lib/serverTable";
import { useAuthGuard } from "./useAuthGuard";
import { useDebouncedValue } from "./useDebouncedValue";

/**
 * Everything a server-side table needs: the page, page size, search, sort and filters live in the
 * URL (so refresh, back and shared links work); one request per change; the old rows stay on
 * screen, dimmed, while the next page loads; the next page is fetched ahead.
 *
 *   const table = useServerTable({
 *     name: "admin-pages",                                   // query-key name, used to refresh the table
 *     fetcher: (params, opts) => fetchList("/api/admin/pages", params, opts),
 *     defaults: { sort: "created_at", order: "desc", filters: { status: "" } },
 *   });
 *   <DataTable table={table} columns={...} />
 *
 * After a change on the server (create, edit, delete) call `table.refresh()`.
 * Set `urlSync: false` for a table inside a modal or tab so it does not touch the address bar,
 * and `urlPrefix` when one screen has two tables.
 */
export function useServerTable({ name, fetcher, defaults = {}, urlSync = true, urlPrefix = "", enabled = true }) {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [localState, setLocalState] = useState(() => readTableState(new URLSearchParams(), defaults));
  const state = urlSync ? readTableState(searchParams, defaults, urlPrefix) : localState;

  const update = useCallback((patch, { replace = true } = {}) => {
    if (urlSync) {
      setSearchParams((prev) => {
        const current = readTableState(prev, defaults, urlPrefix);
        return writeTableState(prev, applyPatch(current, patch), defaults, urlPrefix);
      }, { replace });
    } else {
      setLocalState((s) => applyPatch(s, patch));
    }
  }, [urlSync, setSearchParams, urlPrefix]); // eslint-disable-line react-hooks/exhaustive-deps

  // Search: the box updates at once, the request goes out 300 ms after typing stops.
  const [search, setSearch] = useState(state.q);
  const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);
  useEffect(() => {
    const term = debouncedSearch.trim();
    if (term !== state.q) update({ q: term });
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setSearch((current) => (current.trim() === state.q ? current : state.q)); // back button, clear
  }, [state.q]);

  const params = buildListParams(state);
  const query = useQuery({
    queryKey: QK.LIST(name, params),
    queryFn: ({ signal }) => fetcher(params, { signal }),   // a newer request cancels the older one
    placeholderData: keepPreviousData,
    enabled,
  });
  useAuthGuard(query.error);

  const data = query.data;
  const pages = totalPages(data?.count ?? 0, state.pageSize);
  const listKey = JSON.stringify(params);

  // Fetch the next page ahead of the click.
  useEffect(() => {
    if (!data?.hasNext || query.isPlaceholderData) return;
    const next = buildListParams({ ...state, page: state.page + 1 });
    qc.prefetchQuery({
      queryKey: QK.LIST(name, next),
      queryFn: ({ signal }) => fetcher(next, { signal }),
      staleTime: 30_000,
    });
  }, [data, query.isPlaceholderData, listKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page no longer exists (last row deleted, old link): go to the last real page.
  useEffect(() => {
    if (query.isPlaceholderData || !data) return;
    if (data.items.length === 0 && state.page > 1) update({ page: totalPages(data.count, state.pageSize) });
  }, [data, query.isPlaceholderData]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearAll = () => {
    setSearch("");
    update({ q: "", filters: defaults.filters || {} });
  };

  return {
    rows: data?.items ?? [],
    total: data?.count ?? 0,
    meta: data?.meta ?? {},
    hasNext: data?.hasNext ?? false,
    page: state.page,
    pageSize: state.pageSize,
    totalPages: pages,
    sort: state.sort,
    order: state.order,
    filters: state.filters,
    q: state.q,
    search,
    setSearch,
    setPage: (page) => update({ page }, { replace: false }),   // paging adds a history entry
    setPageSize: (pageSize) => update({ pageSize }),
    setFilter: (key, value) => update({ filters: { [key]: value } }),
    toggleSort: (key, firstOrder) => update(nextSort(state, key, firstOrder)),
    clearAll,
    narrowed: isNarrowed(state, defaults),
    isLoading: query.isPending,                  // first load: show skeleton rows
    isRefreshing: query.isFetching && !query.isPending,   // later loads: keep rows, dim them
    error: query.error,
    retry: () => query.refetch(),
    refresh: () => qc.invalidateQueries({ queryKey: QK.LIST_ALL(name) }),
  };
}
