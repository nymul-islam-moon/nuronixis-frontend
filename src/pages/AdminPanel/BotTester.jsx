import Layout from "../../components/Layout";
import TesterTab from "./SystemMonitor/TesterTab";

// Admin → Test Lab: reproduce a page owner's complaint on a test page, or check how the
// system holds up under load. Nothing is sent to Meta and no real customer is touched.
export default function BotTester() {
  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Test Lab</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Ask the bot as a test customer, run a load test, and read the report. Nothing goes to Meta and no real customer is touched.
          </p>
        </div>
        <TesterTab />
      </div>
    </Layout>
  );
}
