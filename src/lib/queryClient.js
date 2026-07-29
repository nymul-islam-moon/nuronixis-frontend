import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,   // treat data as fresh for 30s — no background refetch during that window
      gcTime: 5 * 60_000, // keep unused cache entries for 5 min
      retry: (count, err) => err?.message !== "UNAUTHORIZED" && count < 1,
      refetchOnWindowFocus: true,
    },
  },
});
