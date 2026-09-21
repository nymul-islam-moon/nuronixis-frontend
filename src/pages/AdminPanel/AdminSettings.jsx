import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchServerConfig, saveServerConfig } from "../../api";

const fmtNumber = (n) => Number(n ?? 0).toLocaleString("en-US");

export default function AdminSettings() {
  useAuthGuard("admin");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
  });

  const [form, setForm] = useState({
    server_name: "",
    server_size_gb: "",
    server_price_bdt: "",
    server_duration_days: "30",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.configured) {
      setForm({
        server_name: data.server_name || "",
        server_size_gb: String(data.server_size_gb ?? ""),
        server_price_bdt: String(data.server_price_bdt ?? ""),
        server_duration_days: String(data.server_duration_days ?? ""),
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: saveServerConfig,
    onSuccess: () => {
      setError("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      queryClient.invalidateQueries({ queryKey: ["admin_server_config"] });
    },
    onError: (err) => setError(err.message || "Failed to save server settings."),
  });

  const handleChange = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const payload = {
      server_name: form.server_name.trim(),
      server_size_gb: parseFloat(form.server_size_gb),
      server_price_bdt: parseInt(form.server_price_bdt, 10),
      server_duration_days: parseInt(form.server_duration_days, 10),
    };
    if (!payload.server_name) return setError("Server name is required.");
    if (!(payload.server_size_gb > 0)) return setError("Server size (GB) must be greater than 0.");
    if (!(payload.server_price_bdt > 0)) return setError("Server price must be greater than 0.");
    if (!(payload.server_duration_days > 0)) return setError("Duration (days) must be greater than 0.");
    mutation.mutate(payload);
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-8 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Settings
          </h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            System-wide configuration. Server settings drive real cost and capacity
            math used throughout the subscription system.
          </p>
        </div>

        {/* ── Server section ── */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>🖥️</span> Server
              </h3>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                Single server, edited in place. Every subscription plan's product
                capacity and real cost is computed from this record.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Server Name" hint="A label for your own reference.">
                  <input
                    type="text"
                    value={form.server_name}
                    onChange={handleChange("server_name")}
                    placeholder="e.g. DigitalOcean — Growth VPS"
                    className={inputCls}
                  />
                </Field>
                <Field label="Server Size (GB)" hint="Disk size — drives max-products capacity.">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={form.server_size_gb}
                    onChange={handleChange("server_size_gb")}
                    placeholder="e.g. 80"
                    className={inputCls}
                  />
                </Field>
                <Field label="Server Price (BDT)" hint="Price for one billing period below.">
                  <input
                    type="number"
                    min="1"
                    value={form.server_price_bdt}
                    onChange={handleChange("server_price_bdt")}
                    placeholder="e.g. 3000"
                    className={inputCls}
                  />
                </Field>
                <Field label="Duration (days)" hint="What the price above covers, e.g. 30 for monthly.">
                  <input
                    type="number"
                    min="1"
                    value={form.server_duration_days}
                    onChange={handleChange("server_duration_days")}
                    placeholder="30"
                    className={inputCls}
                  />
                </Field>
              </div>

              {error && (
                <p className="text-xs font-bold text-rose-500 bg-rose-50 dark:bg-rose-500/10 rounded-xl px-4 py-2.5">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 transition-colors"
                >
                  {mutation.isPending ? "Saving…" : "Save Server Settings"}
                </button>
                {saved && (
                  <span className="text-xs font-bold text-emerald-500">✓ Saved</span>
                )}
              </div>
            </form>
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

const inputCls =
  "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/40 " +
  "px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 " +
  "focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500";

function Field({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

function Stat({ label, value, emphasis }) {
  const color =
    emphasis === "danger"
      ? "text-rose-500"
      : emphasis === "success"
      ? "text-emerald-500"
      : "text-slate-900 dark:text-white";
  return (
    <div className="p-4 rounded-2xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800/80 space-y-1.5">
      <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
        {label}
      </p>
      <p className={`text-sm font-black ${color}`}>{value}</p>
    </div>
  );
}
