import { useSearchParams } from "react-router-dom";
import Layout from "../../../components/Layout";
import OverviewTab from "./OverviewTab";
import WorkersTab from "./WorkersTab";
import LogsTab from "./LogsTab";
import ErrorsTab from "./ErrorsTab";
import StorageTab from "./StorageTab";
import ServerTab from "./ServerTab";
import TokensTab from "./TokensTab";
import SchedulersTab from "./SchedulersTab";
import Tabs from "../../../components/Tabs";

// Admin → System Monitor (N50): health, server & capacity, logs, errors,
// storage + cleanup, Bot Tester access tokens and the scheduled jobs. The tab lives in the URL (?tab=logs) so a link
// to one tab can be shared.
const TABS = [
  ["overview", "Overview"],
  ["server", "Server & Capacity"],
  ["workers", "Workers"],
  ["logs", "Logs"],
  ["errors", "Errors"],
  ["storage", "Storage"],
  ["tokens", "Access Tokens"],
  ["schedulers", "Schedulers"],
];

export default function SystemMonitor() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab") : "overview";
  const rid = params.get("rid") || "";

  const go = (key, extra = {}) => setParams({ tab: key, ...extra });

  return (
    <Layout>
      <div className="page-wrap">
        <div>
          <h1 className="page-title">System Monitor</h1>
          <p className="page-sub">
            Server health, logs and errors in one place.
          </p>
        </div>

        <Tabs items={TABS.map(([key, label]) => ({ key, label }))} value={tab} onChange={go} />

        {tab === "overview" && <OverviewTab onOpenWorkers={() => go("workers")} />}
        {tab === "server" && <ServerTab />}
        {tab === "workers" && <WorkersTab />}
        {tab === "logs" && <LogsTab key={rid} initialRid={rid} />}
        {tab === "errors" && <ErrorsTab onShowLogs={(r) => go("logs", r ? { rid: r } : {})} />}
        {tab === "storage" && <StorageTab />}
        {tab === "tokens" && <TokensTab />}
        {tab === "schedulers" && <SchedulersTab />}
      </div>
    </Layout>
  );
}
