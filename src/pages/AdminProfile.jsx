import { useQuery } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { fetchAdminMe } from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

export default function AdminProfile() {
  useAuthGuard("admin");

  const { data, isLoading } = useQuery({
    queryKey: ["admin_me"],
    queryFn: fetchAdminMe,
  });

  const admin = data ?? {};
  const loadFailed = !isLoading && !data;

  return (
    <Layout>
      <div className="mx-auto max-w-[970px]">
        <h2 className="mb-5 text-xl font-semibold text-gray-800 dark:text-white/90 lg:mb-7">
          Profile
        </h2>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
          {/* Header card — avatar + name + email */}
          <div className="p-5 mb-6 border border-gray-200 rounded-2xl dark:border-gray-800 lg:p-6">
            <div className="flex flex-col items-center gap-5 xl:flex-row xl:items-center xl:gap-6">
              <div className="w-20 h-20 overflow-hidden border border-gray-200 rounded-full dark:border-gray-800 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <img
                  src="/cuebee-logo.png"
                  alt="admin avatar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 text-center xl:text-left">
                {isLoading ? (
                  <>
                    <div className="mx-auto xl:mx-0 mb-2 h-5 w-40 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
                    <div className="mx-auto xl:mx-0 h-4 w-56 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
                  </>
                ) : loadFailed ? (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Could not load profile.
                  </p>
                ) : (
                  <>
                    <h4 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">
                      {admin.full_name || "Admin"}
                    </h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {admin.email}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div className="p-5 border border-gray-200 rounded-2xl dark:border-gray-800 lg:p-6">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white/90 lg:mb-6 mb-4">
              Personal Information
            </h4>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-x-32">
              <InfoField label="Full name" value={admin.full_name} loading={isLoading} />
              <InfoField label="Email address" value={admin.email} loading={isLoading} />
              <InfoField label="Role" value="Admin" loading={isLoading} />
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
    <div>
      <p className="mb-2 text-xs leading-normal text-gray-500 dark:text-gray-400">
        {label}
      </p>
      {loading ? (
        <div className="h-5 w-48 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
      ) : (
        <p
          className={
            "text-sm font-medium text-gray-800 dark:text-white/90 " +
            (mono ? "font-mono break-all" : "")
          }
        >
          {value || "—"}
        </p>
      )}
    </div>
  );
}
