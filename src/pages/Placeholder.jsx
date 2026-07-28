import Layout from "../components/Layout";

export default function Placeholder({ title }) {
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">{title}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage and view your {title.toLowerCase()} here.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center min-h-[300px] rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center mb-4">
            <svg
              className="w-7 h-7 text-brand-500 dark:text-brand-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
              />
            </svg>
          </div>
          <h2 className="text-base font-semibold text-gray-700 dark:text-white/80 mb-1">Coming soon</h2>
          <p className="text-sm text-gray-400 dark:text-gray-500 max-w-xs">
            This module is under development and will be available soon.
          </p>
        </div>
      </div>
    </Layout>
  );
}
