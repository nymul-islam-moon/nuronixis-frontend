import Layout from "../../components/Layout";
import TesterTab from "./SystemMonitor/TesterTab";

// Admin → Bot Tester: ask the bot a question as a test customer on any page and
// see the reply and every step it took. Nothing is sent to Meta.
export default function BotTester() {
  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Bot Tester</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Check how the bot answers a customer, without Meta and without touching real customers.
          </p>
        </div>
        <TesterTab />
      </div>
    </Layout>
  );
}
