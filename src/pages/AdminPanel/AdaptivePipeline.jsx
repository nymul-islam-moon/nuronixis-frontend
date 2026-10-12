import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import ViewModal from "../../components/ViewModal";
import KebabMenu from "../../components/KebabMenu";
import {
  fetchAdaptiveOverview,
  fetchAdaptiveProducts,
  reprocessAdaptiveProducts,
  clearAdaptiveQueryCache,
} from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";

const TIER_COLORS = {
  thin:   "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  normal: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  heavy:  "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400",
  unclassified: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
};

const STATUS_COLORS = {
  ok:      "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  partial: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  failed:  "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  unprocessed: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
};

function Chip({ label, palette }) {
  const cls = palette[label] || "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400";
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${cls}`}>
      {label}
    </span>
  );
}

function Metric({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{value}</p>
      {sub && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function BreakdownCard({ title, counts, palette }) {
  const total = Object.values(counts || {}).reduce((a, b) => a + Number(b || 0), 0);
  const entries = Object.entries(counts || {});
  return (
    <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">{title}</h3>
        <span className="text-xs text-gray-400 dark:text-gray-500">{total} total</span>
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500">No data yet.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between">
              <Chip label={k} palette={palette} />
              <span className="text-sm font-mono text-gray-700 dark:text-gray-300">{v}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CacheCard({ stats }) {
  const s = stats || {};
  const pct = ((s.hit_rate || 0) * 100).toFixed(1);
  return (
    <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
      <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90 mb-4">Query expansion cache</h3>
      <div className="grid grid-cols-2 gap-3">
        <Metric label="Hit rate" value={`${pct}%`} sub={`${s.hits ?? 0} hits / ${s.misses ?? 0} misses`} />
        <Metric label="Size" value={`${s.size ?? 0} / ${s.max_size ?? 0}`} sub={`TTL ${((s.ttl_seconds ?? 0) / 3600).toFixed(0)}h`} />
      </div>
    </div>
  );
}

function fmtUpdated(iso) {
  return iso ? new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
}

function ProductsTable({ items }) {
  const [view, setView] = useState(null);
  if (!items || items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 p-10 text-center">
        <p className="text-sm text-gray-400 dark:text-gray-500">No products match this filter.</p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 dark:bg-white/[0.02] text-left text-xs uppercase text-gray-400 dark:text-gray-500 tracking-wide">
          <tr>
            <th className="px-5 py-3">Product</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3">Updated</th>
            <th className="px-5 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id} className="border-t border-gray-100 dark:border-gray-800">
              <td className="px-5 py-3">
                <div className="font-medium text-gray-800 dark:text-white/90">{p.product_name}</div>
                {p.category && <div className="text-xs text-gray-400 dark:text-gray-500">{p.category}</div>}
              </td>
              <td className="px-5 py-3"><Chip label={p.normalization_status || "unprocessed"} palette={STATUS_COLORS} /></td>
              <td className="px-5 py-3 text-xs text-gray-500 dark:text-gray-400">{fmtUpdated(p.updated_at)}</td>
              <td className="px-5 py-3 text-right"><KebabMenu items={[{ label: "View", onClick: () => setView(p) }]} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {view && (
        <ViewModal
          title={view.product_name}
          onClose={() => setView(null)}
          fields={[
            { label: "Category", value: view.category },
            { label: "Tier", value: <Chip label={view.normalization_tier || "unclassified"} palette={TIER_COLORS} /> },
            { label: "Status", value: <Chip label={view.normalization_status || "unprocessed"} palette={STATUS_COLORS} /> },
            { label: "Identity vector", value: view.has_identity_vec ? "Yes" : "No" },
            { label: "Semantic vector", value: view.has_semantic_vec ? "Yes" : "No" },
            { label: "Full vector", value: view.has_full_vec ? "Yes" : "No" },
            { label: "Notes", value: view.notes_count },
            { label: "Updated", value: fmtUpdated(view.updated_at) },
          ]}
        />
      )}
    </div>
  );
}

export default function AdaptivePipeline() {
  const queryClient = useQueryClient();

  const [filterTier, setFilterTier] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [banner, setBanner] = useState(null); // { kind: "ok"|"err", text: string }

  const overview = useQuery({
    queryKey: ["adaptive-overview"],
    queryFn: () => fetchAdaptiveOverview(),
  });

  const products = useQuery({
    queryKey: ["adaptive-products", filterTier, filterStatus],
    queryFn: () => fetchAdaptiveProducts({
      tier: filterTier || undefined,
      status: filterStatus || undefined,
      limit: 100,
    }),
  });

  useAuthGuard(overview.error, products.error);

  const reprocess = useMutation({
    mutationFn: (payload) => reprocessAdaptiveProducts(payload),
    onSuccess: (data) => {
      setBanner({ kind: "ok", text: `Reprocess done: ${data.updated} updated, ${data.failed} failed (of ${data.selected} selected).` });
      queryClient.invalidateQueries({ queryKey: ["adaptive-overview"] });
      queryClient.invalidateQueries({ queryKey: ["adaptive-products"] });
    },
    onError: (err) => setBanner({ kind: "err", text: err.message }),
  });

  const clearCache = useMutation({
    mutationFn: () => clearAdaptiveQueryCache(),
    onSuccess: (data) => {
      setBanner({ kind: "ok", text: `Query cache cleared — removed ${data.removed_entries} entries.` });
      queryClient.invalidateQueries({ queryKey: ["adaptive-overview"] });
    },
    onError: (err) => setBanner({ kind: "err", text: err.message }),
  });

  return (
    <Layout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">Adaptive Pipeline</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Classify → normalize → embed. Reprocess re-runs the pipeline on any subset of products without a CSV re-upload.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => reprocess.mutate({ include_unprocessed: true, limit: 100 })}
              disabled={reprocess.isPending}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
            >
              {reprocess.isPending ? "Reprocessing..." : "Reprocess unprocessed (≤100)"}
            </button>
            <button
              onClick={() => reprocess.mutate({ status: "partial", limit: 100 })}
              disabled={reprocess.isPending}
              className="rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.03] disabled:opacity-50"
            >
              Retry partial (≤100)
            </button>
            <button
              onClick={() => clearCache.mutate()}
              disabled={clearCache.isPending}
              className="rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.03] disabled:opacity-50"
            >
              Clear query cache
            </button>
          </div>
        </div>

        {banner && (
          <div className={`rounded-lg px-4 py-2.5 text-sm ${banner.kind === "ok"
            ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400"
            : "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"}`}>
            {banner.text}
          </div>
        )}

        {overview.isLoading && <div className="text-sm text-gray-400 dark:text-gray-500">Loading overview...</div>}
        {overview.isError && <div className="text-sm text-red-500">{overview.error.message}</div>}

        {overview.data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <BreakdownCard title="By tier" counts={overview.data.counts_by_tier} palette={TIER_COLORS} />
            <BreakdownCard title="By status" counts={overview.data.counts_by_status} palette={STATUS_COLORS} />
            <CacheCard stats={overview.data.query_expansion_cache} />
          </div>
        )}

        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Products</h3>
            <div className="flex gap-2">
              <select
                value={filterTier}
                onChange={(e) => setFilterTier(e.target.value)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300"
              >
                <option value="">All tiers</option>
                <option value="thin">thin</option>
                <option value="normal">normal</option>
                <option value="heavy">heavy</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300"
              >
                <option value="">All statuses</option>
                <option value="ok">ok</option>
                <option value="partial">partial</option>
                <option value="failed">failed</option>
                <option value="unprocessed">unprocessed</option>
              </select>
            </div>
          </div>
          {products.isLoading && <div className="text-sm text-gray-400 dark:text-gray-500">Loading products...</div>}
          {products.isError && <div className="text-sm text-red-500">{products.error.message}</div>}
          {products.data && <ProductsTable items={products.data.items} />}
        </div>
      </div>
    </Layout>
  );
}
