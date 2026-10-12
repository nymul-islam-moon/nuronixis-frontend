import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { fetchServerConfig, uploadSiteLogo, deleteSiteLogo } from "../../api";
import BrandLogo from "../../components/BrandLogo";
import { ConfirmModal } from "../../components/Modal";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useBranding, BRANDING_QUERY_KEY } from "../../hooks/useBranding";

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
            System-wide configuration. Branding is edited here; server specs are set in
            .env and shown read-only.
          </p>
        </div>

        <BrandingSection />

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

const LOGO_TYPES = "image/png,image/jpeg,image/webp";

// Website logo shown in the header, sidebar, login screens, home and legal
// pages, and as the browser tab icon. Stored on the server under
// media/site/branding/ (re-encoded as PNG, max 1024 px).
function BrandingSection() {
  const queryClient = useQueryClient();
  const { logoUrl } = useBranding();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: BRANDING_QUERY_KEY });

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null); setNotice(null); setBusy(true);
    try {
      await uploadSiteLogo(file);
      await refresh();
      setNotice("Logo updated. It now shows across the website and admin panel.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async () => {
    setError(null); setNotice(null); setBusy(true);
    try {
      await deleteSiteLogo();
      await refresh();
      setConfirmRemove(false);
      setNotice("Logo removed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <span>🎨</span> Branding
        </h3>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          The logo used across the website, the admin and page-owner panels, and the browser tab.
        </p>
      </div>

      <SuccessAlert message={notice} />
      <ErrorAlert message={error} />

      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="flex items-end gap-4">
          <BrandLogo className="w-24 h-24 rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700" />
          <BrandLogo className="w-12 h-12 rounded-full ring-1 ring-slate-200 dark:ring-slate-700" />
          <BrandLogo className="w-8 h-8 rounded-full ring-1 ring-slate-200 dark:ring-slate-700" />
        </div>
        <div className="flex-1 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {logoUrl ? "Current logo, shown at the sizes used in the app." : "No logo uploaded yet — the letter mark is shown instead."}
            <br />
            Square image, <strong>1024 × 1024 PNG</strong> recommended (PNG, JPG or WebP, at least 128 px, up to 5 MB).
            Keep the mark centred with some padding — small sizes are shown in a circle.
          </p>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept={LOGO_TYPES} className="hidden" onChange={onPick} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl shadow-sm shadow-brand-600/20 transition-all disabled:opacity-50"
            >
              {busy ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
            </button>
            {logoUrl && (
              <button
                type="button"
                onClick={() => { setError(null); setConfirmRemove(true); }}
                disabled={busy}
                className="px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 text-xs font-bold rounded-xl transition-all disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmRemove}
        onClose={() => { if (!busy) setConfirmRemove(false); }}
        onConfirm={onRemove}
        loading={busy}
        title="Remove the logo?"
        subtitle="You can upload a new one any time"
        confirmText="Remove"
        loadingText="Removing…"
        message="The website, panels and browser tab will show the letter mark until a new logo is uploaded."
      />
    </div>
  );
}
