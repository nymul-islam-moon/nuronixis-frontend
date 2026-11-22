import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { fetchAdminMe } from "../../api";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import BrandLogo from "../../components/BrandLogo";

export default function AdminProfile() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin_me"],
    queryFn: fetchAdminMe,
  });
  useAuthGuard(error);

  const admin = data ?? {};
  const loadFailed = !isLoading && !data;

  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-8 pb-12">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Admin Profile
            </h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Manage and view your administrator account credentials.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Header Card — Avatar + Name + Quick Meta */}
          <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-white/90 via-brand-50/70 to-indigo-100/60 backdrop-blur-xl shadow-xl shadow-slate-200/60 dark:border-white/10 dark:from-white/[0.07] dark:via-brand-500/[0.08] dark:to-indigo-500/[0.06] dark:shadow-black/30 p-5 sm:p-8 text-slate-900 dark:text-slate-900 dark:text-white shadow-xl">
            <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
            
            <div className="relative z-10 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              {/* Avatar Container */}
              <div className="relative shrink-0">
                <div className="w-24 h-24 overflow-hidden rounded-2xl border-2 border-white/20 bg-slate-800/80 backdrop-blur-md shadow-2xl flex items-center justify-center p-1">
                  <BrandLogo className="w-full h-full rounded-xl" />
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-slate-900"></span>
                </span>
              </div>

              {/* Identity Info */}
              <div className="flex-1 text-center sm:text-left space-y-2">
                {isLoading ? (
                  <div className="space-y-2">
                    <div className="mx-auto sm:mx-0 h-6 w-48 rounded-lg bg-white/10 animate-pulse" />
                    <div className="mx-auto sm:mx-0 h-4 w-64 rounded-lg bg-white/10 animate-pulse" />
                  </div>
                ) : loadFailed ? (
                  <p className="text-xs font-bold text-rose-400">
                    Failed to load administrator details.
                  </p>
                ) : (
                  <>
                    <div className="flex items-center justify-center sm:justify-start gap-2.5">
                      <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                        {admin.full_name || "System Admin"}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-0.5 text-[10px] font-extrabold text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                        ★ Superadmin
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {admin.email || "—"}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Personal Information Details Card */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>🛡️</span> Account Information
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <InfoField label="Full Name" value={admin.full_name} loading={isLoading} />
              <InfoField label="Email Address" value={admin.email} loading={isLoading} />
              <InfoField label="Role" value="Administrator" loading={isLoading} />
              <InfoField
                label="Admin ID"
                value={admin.id}
                loading={isLoading}
                mono
              />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function InfoField({ label, value, loading, mono = false }) {
  return (
    <div className="p-4 rounded-2xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800/80 space-y-1.5 transition-all">
      <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
        {label}
      </p>
      {loading ? (
        <div className="h-5 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <p
          className={
            "text-xs font-bold text-slate-900 dark:text-white " +
            (mono ? "font-mono text-[11px] break-all text-slate-700 dark:text-slate-300" : "")
          }
        >
          {value || "—"}
        </p>
      )}
    </div>
  );
}