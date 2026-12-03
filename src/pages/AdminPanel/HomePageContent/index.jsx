import { useState } from "react";
import Layout from "../../../components/Layout";
import FaqTab from "./FaqTab";
import ReviewsTab from "./ReviewsTab";
import OfferTab from "./OfferTab";
import Tabs from "../../../components/Tabs";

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
      <div className="page-wrap">
        <div>
          <h1 className="page-title">Home page</h1>
          <p className="page-sub">The content of the public home page that you manage.</p>
        </div>
        {TABS.length > 1 && (
          <Tabs items={TABS.map((t) => ({ key: t.key, label: t.title }))} value={tab} onChange={setTab} />
        )}
        <Body />
      </div>
    </Layout>
  );
}
