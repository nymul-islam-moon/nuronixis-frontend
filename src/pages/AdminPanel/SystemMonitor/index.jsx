import { Navigate, useSearchParams } from "react-router-dom";
import Layout from "../../../components/Layout";
import OverviewTab from "./OverviewTab";
import WorkersTab from "./WorkersTab";
import LogsTab from "./LogsTab";
import ErrorsTab from "./ErrorsTab";
import StorageTab from "./StorageTab";
import ServerTab from "./ServerTab";
import TokensTab from "./TokensTab";

// Admin → System Monitor (N50): health, server & capacity, logs, errors,
// storage + cleanup and Bot Tester access tokens. The tab lives in the URL (?tab=logs) so a link
// to one tab can be shared.
const TABS = [
  ["overview", "Overview"],
  ["server", "Server & Capacity"],
  ["workers", "Workers"],
  ["logs", "Logs"],
  ["errors", "Errors"],
  ["storage", "Storage"],
  ["tokens", "Access Tokens"],
];

export default function SystemMonitor() {
  const [params, setParams] = useSearchParams();
  // The Bot Tester used to be a tab here; old links go to its own page.
  if (params.get("tab") === "tester") return <Navigate to="/admin/tester" replace />;
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab") : "overview";
  const rid = params.get("rid") || "";

  const go = (key, extra = {}) => setParams({ tab: key, ...extra });

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">System Monitor</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Server health, logs and errors in one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 sm:flex-nowrap sm:overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-1">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              onClick={() => go(key)}
              className={`whitespace-nowrap rounded-xl px-3 sm:px-4 py-2 text-sm font-bold transition-colors ${
                tab === key
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "overview" && <OverviewTab onOpenWorkers={() => go("workers")} />}
        {tab === "server" && <ServerTab />}
        {tab === "workers" && <WorkersTab />}
        {tab === "logs" && <LogsTab key={rid} initialRid={rid} />}
        {tab === "errors" && <ErrorsTab onShowLogs={(r) => go("logs", r ? { rid: r } : {})} />}
        {tab === "storage" && <StorageTab />}
        {tab === "tokens" && <TokensTab />}
      </div>
    </Layout>
  );
}
