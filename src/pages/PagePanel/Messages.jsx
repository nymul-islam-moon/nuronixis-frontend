import Layout from "../../components/Layout";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { useInbox } from "../../hooks/useInbox";
import { card } from "../../lib/uiClasses";
import ChatPane from "./Messages/ChatPane";
import CustomerList from "./Messages/CustomerList";

// Page panel → Messages: what customers wrote in the last 24 hours, what the bot answered and what you wrote.
// Replying here pauses the bot for a minute; "Pause bot" keeps it quiet for longer. Older history is in Messenger.
// The panel fills the dashboard area (the height is the screen minus the header and the page padding).
export default function Messages() {
  usePageAuthGuard();
  const d = useInbox();
  return (
    <Layout>
      <div className={`${card} grid h-[calc(100dvh-7rem)] min-h-[480px] overflow-hidden md:h-[calc(100dvh-8rem)] 2xl:h-[calc(100dvh-10rem)] lg:grid-cols-[340px_1fr]`}>
        <div className={`${d.selected ? "hidden lg:block" : ""} min-h-0 border-slate-100 lg:border-r dark:border-slate-800`}>
          <CustomerList d={d} />
        </div>
        <div className={`${d.selected ? "" : "hidden lg:block"} min-h-0`}>
          <ChatPane d={d} />
        </div>
      </div>
    </Layout>
  );
}
