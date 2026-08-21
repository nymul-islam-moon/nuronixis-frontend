import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { fetchAdminLlmStats } from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";

const REFETCH_MS = 30_000;

export default function AdminLlmStats() {
  useAuthGuard("admin");

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-llm-stats"],
    queryFn: fetchAdminLlmStats,
    refetchInterval: REFETCH_MS,
  });

  const ic = data?.intent_cache;
  const uq = data?.unrecognized_queries;

  return (
    <Layout>
      <div className="mx-auto max-w-[1000px] space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">LLM cache stats</h2>
          <button onClick={() => refetch()}
                  disabled={isFetching}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
            {isFetching ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {isError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-500/10 dark:text-red-300">
            {error?.message || "Failed to load."}
          </div>
        ) : (
          <>
            <StatsSection
              title="IntentCache (exact + embedding classify cache)"
              sub="Every non-product classify (greeting / small talk / business_info / off_topic / identity_probe) is cached here — first the normalized-string exact match, then a 1536-dim embedding cosine lookup for near-duplicates."
              stats={ic}
              loading={isLoading}
            />
            <StatsSection
              title="UnrecognizedQuery"
              sub="Single-word garbage exact-match cache — dispatches to a canned reply without any LLM call."
              stats={uq}
              loading={isLoading}
            />
          </>
        )}
      </div>
    </Layout>
  );
}

function StatsSection({ title, sub, stats, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
      <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">{title}</h3>
      <p className="mt-1 mb-5 text-xs text-gray-500 dark:text-gray-400">{sub}</p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card label="Entries" value={loading ? "…" : (stats?.entries ?? 0).toLocaleString()} />
        <Card label="Cumulative hits" value={loading ? "…" : (stats?.total_hits ?? 0).toLocaleString()} />
        <Card label="Avg hits / entry" value={loading ? "…" : (stats?.avg_hits_per_entry ?? 0).toFixed(3)} />
        <Card label="Last activity" value={loading ? "…" : fmt(stats?.last_used_at)} mono />
      </div>
    </div>
  );
}

function Card({ label, value, mono = false }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-white/[0.02]">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-1 text-lg font-semibold text-gray-800 dark:text-white/90 ${mono ? "font-mono text-sm" : ""}`}>
        {value || "—"}
      </p>
    </div>
  );
}

function fmt(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}
