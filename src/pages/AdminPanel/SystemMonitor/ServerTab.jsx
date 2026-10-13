import { useQuery } from "@tanstack/react-query";
import { fetchServerConfig } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { Card, Skeleton, Tile } from "./ui";

const fmtNumber = (n) => Number(n ?? 0).toLocaleString("en-US");

// Server specs (read-only, set in .env) and the capacity / cost numbers that
// every subscription plan is computed from. Moved here from the old
// Admin → Settings → System Settings page.
export default function ServerTab() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
  });
  useAuthGuard(error);

  if (isLoading) return <Card title="Server"><Skeleton rows={4} /></Card>;
  if (error) return <Card title="Server"><p className="text-sm text-rose-600">{error.message}</p></Card>;

  return (
    <div className="space-y-6">
      <Card
        title="Server"
        subtitle="Set via SERVER_NAME / SERVER_CORES / SERVER_SIZE_GB / SERVER_PRICE_BDT / SERVER_DURATION_DAYS in .env, applied when the containers start. Every subscription plan's product capacity and real cost is computed from these values."
      >
        {!data?.configured ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
            ⚠️ Server not fully configured — set SERVER_NAME, SERVER_SIZE_GB, SERVER_PRICE_BDT and SERVER_DURATION_DAYS in .env and restart.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Server name" value={data.server_name} />
            <Tile label="Disk size" value={`${fmtNumber(data.server_size_gb)} GB`} />
            <Tile label="Price" value={`৳${fmtNumber(data.server_price_bdt)}`} />
            <Tile label="Billing period" value={`${fmtNumber(data.server_duration_days)} days`} />
          </div>
        )}
      </Card>

      {data?.configured && (
        <Card
          title="Computed capacity & cost"
          subtitle="Capacity is based on the real per-product Postgres footprint (text fields + 3 embedding vectors + index/WAL overhead), not an estimate. Total cost per product combines that storage cost with the real worst-case LLM enrichment cost (normalize + 3 embeddings, bounded by the field-length caps enforced at upload). This feeds the live capacity status and the plan calculator."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Total product capacity" value={`${fmtNumber(data.total_product_capacity)} products`} />
            <Tile label="Currently allocated" value={`${fmtNumber(data.allocated_product_slots)} products`} />
            <Tile
              label="Remaining capacity"
              value={`${fmtNumber(data.remaining_product_capacity)} products`}
              tone={data.remaining_product_capacity === 0 ? "down" : "ok"}
            />
            <Tile label="Cost per GB" value={`৳${data.cost_per_gb_bdt}`} />
            <Tile label="Total cost per product" value={`৳${data.cost_per_product_bdt}`} />
            <Tile label="— Storage only" value={`৳${(data.cost_per_product_storage_bdt ?? 0).toFixed(6)}`} />
            <Tile label="— LLM enrichment only" value={`৳${(data.cost_per_product_llm_bdt ?? 0).toFixed(4)}`} />
            <Tile label="Cost per message" value={`৳${data.cost_per_message_bdt}`} />
          </div>
        </Card>
      )}
    </div>
  );
}
