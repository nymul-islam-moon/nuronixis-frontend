import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import ViewModal from "../../components/ViewModal";
import KebabMenu from "../../components/KebabMenu";
import { fetchAdminTtfv } from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";

export default function AdminTtfv() {
  const [view, setView] = useState(null);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-ttfv"],
    queryFn: fetchAdminTtfv,
    refetchInterval: 60_000,
  });
  useAuthGuard(error);

  return (
    <Layout>
      <div className="mx-auto max-w-[1100px] space-y-5">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Time-to-first-value</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Time between page creation and its first live product. Lower is better.
        </p>

        {isError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-500/10 dark:text-red-300">
            {error?.message || "Failed to load."}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Card label="Total pages" value={loading(isLoading, data?.total_pages)} />
              <Card label="Activated"   value={loading(isLoading, data?.activated_pages)} />
              <Card label="Still onboarding" value={loading(isLoading, data?.still_onboarding)} />
              <Card label="Activation rate" value={loading(isLoading, data?.activation_rate != null ? `${(data.activation_rate * 100).toFixed(1)}%` : "—")} />
              <Card label="Median TTFV" value={isLoading ? "…" : data?.median_ttfv_human || "—"} accent />
              <Card label="Mean TTFV"   value={isLoading ? "…" : data?.mean_ttfv_human || "—"} accent />
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400">
                      <th className="px-4 py-3">Page</th>
                      <th className="px-4 py-3">TTFV</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
                    ) : (data?.per_page ?? []).length === 0 ? (
                      <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">No pages yet.</td></tr>
                    ) : data.per_page.map((r) => (
                      <tr key={r.page_id} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                        <td className="px-4 py-3 text-gray-800 dark:text-white/90">{r.page_display}</td>
                        <td className="px-4 py-3 text-gray-800 dark:text-white/90 font-medium">{r.ttfv_human || <span className="text-amber-600 dark:text-amber-400">still onboarding</span>}</td>
                        <td className="px-4 py-3 text-right"><KebabMenu items={[{ label: "View", onClick: () => setView(r) }]} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
      {view && (
        <ViewModal
          title={view.page_display}
          onClose={() => setView(null)}
          fields={[
            { label: "Registered", value: fmt(view.created_at) },
            { label: "First product", value: view.first_product_at ? fmt(view.first_product_at) : "Still onboarding" },
            { label: "TTFV", value: view.ttfv_human },
          ]}
        />
      )}
    </Layout>
  );
}

function Card({ label, value, accent = false }) {
  return (
    <div className={`rounded-xl border p-4 ${accent
      ? "border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-brand-500/10"
      : "border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]"}`}>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-1 text-lg font-semibold text-gray-800 dark:text-white/90">{value ?? "—"}</p>
    </div>
  );
}

function loading(isLoading, v) { return isLoading ? "…" : (v ?? 0).toLocaleString?.() ?? v; }
function fmt(iso) { try { return new Date(iso).toLocaleString(); } catch { return iso; } }
