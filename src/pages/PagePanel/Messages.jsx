import Layout from "../../components/Layout";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { useInbox } from "../../hooks/useInbox";
import { card } from "../../lib/uiClasses";
import ChatPane from "./Messages/ChatPane";
import CustomerList from "./Messages/CustomerList";

// Page panel → Messages: what customers wrote in the last 24 hours, what the bot answered and what you wrote.
// Replying here pauses the bot for a minute; "Pause bot" keeps it quiet for longer. Older history is in Messenger.
export default function Messages() {
  usePageAuthGuard();
  const d = useInbox();
  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-4 pb-8">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Messages</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Customers who wrote in the last 24 hours. A conversation disappears 24 hours after the customer's last message;
            for older history, open Messenger.
          </p>
        </div>
        <div className={`${card} grid h-[70vh] min-h-[420px] overflow-hidden lg:grid-cols-[320px_1fr]`}>
          <div className={`${d.selected ? "hidden lg:block" : ""} min-h-0 border-slate-100 lg:border-r dark:border-slate-800`}>
            <CustomerList d={d} />
          </div>
          <div className={`${d.selected ? "" : "hidden lg:block"} min-h-0`}>
            <ChatPane d={d} />
          </div>
        </div>
      </div>
    </Layout>
  );
}
