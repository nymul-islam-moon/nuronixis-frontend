import { useState } from "react";
import Layout from "../../../components/Layout";
import FaqTab from "./FaqTab";
import ReviewsTab from "./ReviewsTab";
import OfferTab from "./OfferTab";

// Admin → Settings → Home page: what the public home page shows that the super admin manages.
const TABS = [
  { key: "faq", title: "FAQ", Body: FaqTab },
  { key: "reviews", title: "Reviews", Body: ReviewsTab },
  { key: "offer", title: "Offer", Body: OfferTab },
];

export default function HomePageContent() {
  const [tab, setTab] = useState(TABS[0].key);
  const Body = TABS.find((t) => t.key === tab).Body;
  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Home page</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">The content of the public home page that you manage.</p>
        </div>
        {TABS.length > 1 && (
          <div className="inline-flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80" role="tablist">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold ${tab === t.key ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>
                {t.title}
              </button>
            ))}
          </div>
        )}
        <Body />
      </div>
    </Layout>
  );
}
