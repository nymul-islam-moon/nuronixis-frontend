import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchServerConfig } from "../../api";

const fmtNumber = (n) => Number(n ?? 0).toLocaleString("en-US");

export default function AdminSettings() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
    // Live worker counts — keep this reasonably fresh without hammering
    // the endpoint on every render.
    refetchInterval: 15_000,
  });
  useAuthGuard(error);

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-8 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Settings
          </h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            System-wide configuration. Server specs are set in .env — this page is a
            live read-only view, not a form.
          </p>
        </div>

        {/* ── Server section ── */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>🖥️</span> Server
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Set via SERVER_NAME / SERVER_CORES / SERVER_SIZE_GB / SERVER_PRICE_BDT /
              SERVER_DURATION_DAYS in .env, applied when the containers start. Every
              subscription plan's product capacity, worker allocation, and real cost is
              computed from these values.
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : !data?.configured ? (
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-4 py-3">
              ⚠️ Server not fully configured — set SERVER_NAME, SERVER_SIZE_GB,
              SERVER_PRICE_BDT and SERVER_DURATION_DAYS in .env and restart.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Stat label="Server Name" value={data.server_name} />
              <Stat label="Disk Size" value={`${fmtNumber(data.server_size_gb)} GB`} />
              <Stat label="Price" value={`৳${fmtNumber(data.server_price_bdt)}`} />
              <Stat label="Billing Period" value={`${fmtNumber(data.server_duration_days)} days`} />
            </div>
          )}
        </div>

        {/* ── Worker pool (live) ── */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>⚙️</span> Worker Pool
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              total_workers = floor(SERVER_CORES × 2 × 0.70), computed once when the
              worker container starts — the rest of the cores are left for Postgres,
              Redis, and the API process itself.
            </p>
          </div>

          {isLoading ? (
            <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : !data?.worker_room_configured ? (
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-4 py-3">
              ⚠️ SERVER_CORES not set in .env — the worker container is running on a
              fallback size until this is set and the containers are restarted.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <Stat label="Cores" value={fmtNumber(data.server_cores)} />
                <Stat label="Total Workers" value={fmtNumber(data.total_workers)} />
                <Stat label="Busy Now" value={fmtNumber(data.busy_workers)} emphasis={data.busy_workers > 0 ? "warn" : undefined} />
                <Stat
                  label="Free Now"
                  value={fmtNumber(data.free_workers)}
                  emphasis={data.free_workers === 0 ? "danger" : "success"}
                />
                <Stat
                  label="Queued"
                  value={fmtNumber(data.queued_jobs)}
                  emphasis={data.queued_jobs >= data.total_workers ? "danger" : undefined}
                />
              </div>
              {data.queued_jobs >= data.total_workers && (
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-4 py-2.5">
                  ⚠️ Room is contended — queued jobs ({fmtNumber(data.queued_jobs)}) meet or exceed
                  total workers. Weighted-fair enqueue is now favoring higher-priority plan tiers for
                  new customer messages.
                </p>
              )}

              <div className="pt-4 mt-1 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">
                  Sell-side commitment (subscriptions, not live activity)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <Stat label="Committed" value={fmtNumber(data.workers_committed)} />
                  <Stat
                    label="Free to Sell"
                    value={fmtNumber(data.workers_free_to_sell)}
                    emphasis={data.workers_free_to_sell === 0 ? "danger" : "success"}
                  />
                  <Stat label="Total Workers" value={fmtNumber(data.total_workers)} />
                </div>
                <p className="mt-3 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Sum of Worker Weight across every active subscription. New plan assignments are
                  blocked once this reaches Total Workers, even if no jobs happen to be running right
                  now — separate from Busy/Free above, which reflect live activity this instant.
                </p>
              </div>
            </>
          )}
        </div>

        {/* ── Derived capacity card ── */}
        {data?.configured && (
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-5">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>📊</span> Computed Capacity &amp; Cost
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Stat label="Total Product Capacity" value={`${fmtNumber(data.total_product_capacity)} products`} />
              <Stat label="Currently Allocated" value={`${fmtNumber(data.allocated_product_slots)} products`} />
              <Stat
                label="Remaining Capacity"
                value={`${fmtNumber(data.remaining_product_capacity)} products`}
                emphasis={data.remaining_product_capacity === 0 ? "danger" : "success"}
              />
              <Stat label="Cost per GB" value={`৳${data.cost_per_gb_bdt}`} />
              <Stat label="Total Cost per Product" value={`৳${data.cost_per_product_bdt}`} />
              <Stat label="— Storage only" value={`৳${(data.cost_per_product_storage_bdt ?? 0).toFixed(6)}`} />
              <Stat label="— LLM enrichment only" value={`৳${(data.cost_per_product_llm_bdt ?? 0).toFixed(4)}`} />
              <Stat label="Cost per Message" value={`৳${data.cost_per_message_bdt}`} />
            </div>
            <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Capacity is based on the real per-product Postgres footprint (text fields +
              3 embedding vectors + index/WAL overhead), not an estimate. Total cost per
              product combines that storage cost with the real worst-case LLM enrichment
              cost (normalize + 3 embeddings, bounded by the field-length caps enforced at
              upload). This feeds the live capacity status and the BundlePack calculator.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}

function Stat({ label, value, emphasis }) {
  const color =
    emphasis === "danger"
      ? "text-rose-500"
      : emphasis === "warn"
      ? "text-amber-500"
      : emphasis === "success"
      ? "text-emerald-500"
      : "text-slate-900 dark:text-white";
  return (
    <div className="p-4 rounded-2xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800/80 space-y-1.5">
      <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
        {label}
      </p>
      <p className={`text-sm font-black ${color}`}>{value ?? "—"}</p>
    </div>
  );
}
