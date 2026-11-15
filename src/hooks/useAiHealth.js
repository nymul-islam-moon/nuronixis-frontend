import { useQuery } from "@tanstack/react-query";
import { fetchAiHealth } from "../api";

// The AI API summary (state ok / warning / down / not_configured / unknown), refreshed every 30 s.
export function useAiHealth(enabled = true) {
  const q = useQuery({ queryKey: ["ai-api-health"], queryFn: fetchAiHealth, refetchInterval: 30_000, enabled });
  const state = q.data?.state;
  return { ...q, isProblem: ["down", "not_configured", "warning"].includes(state) };
}
