import { useState } from "react";
import { unlockMetaReview } from "../api";
import SiteShell, { PageTitle, TextCard } from "../components/SiteShell";
import { APP_NAME, MESSAGE_MEMORY_HOURS } from "../constants/legal";

const SITE = "https://nuronixis.com";

// Public guide for Meta's App Review team: what the app does, why each permission is requested and how to test it.
// The demo sign-ins are not in this file: the server returns them after the guide password is entered.
const buildSections = (REVIEW_MANAGER, REVIEW_PAGE) => [
  {
    title: "1. What the app does",
    body: [
      `${APP_NAME} is an assistant for shops that sell through a Facebook Page. A shop owner (the Page owner) connects their own Facebook Page. Customers who message that Page on Messenger get answers about the shop's products and can place an order. The Page owner reviews and approves every order.`,
      "Three kinds of people are involved: a manager, who sets Pages up for shops; the Page owner, who runs one shop; and customers, who only use Messenger and never sign in. This guide uses a manager account and a Page owner account made for the review.",
    ],
  },
  {
    title: "2. Permissions and where each one is used",
    body: [
      "pages_show_list: after the Page owner signs in with Facebook, we list the Pages they manage so they can choose the one to connect.",
      "pages_manage_metadata: once a Page is chosen, we subscribe that Page to our webhook so we receive its Messenger messages. It is removed again when the owner disconnects.",
      "pages_messaging: we reply to customers who message the connected Page (product answers, cart, order form, order confirmation).",
      "business_management: we read which Business the connected Page belongs to and whether it is verified, and show it in the Meta Connection card.",
      "public_profile: the name and ID of the person who signs in, to tie the connection to their account.",
    ],
  },
  {
    title: "3. Sign-in details for the review",
    body: [
      "Everything is already set up for you: a manager account and a Page owner account that has an active plan and 100 products. No Facebook Page is connected yet. You connect your own.",
      <>Page owner account (sign in at <a href="/page/login">{SITE}/page/login</a>): username <strong>{REVIEW_PAGE.username}</strong>, password <strong>{REVIEW_PAGE.password}</strong>.</>,
      <>Manager account (sign in at <a href="/auth/admin-secure-panel">{SITE}/auth/admin-secure-panel</a>): email <strong>{REVIEW_MANAGER.email}</strong>, password <strong>{REVIEW_MANAGER.password}</strong>. Complete the human check on the sign-in screen first.</>,
      "Using two browser windows side by side, one for the manager and one for the Page owner, makes the steps easier to follow.",
    ],
  },
  {
    title: "4. Part A: look around as the Page owner",
    body: [
      "A1. Sign in as the Page owner. The dashboard shows the Facebook connection as not connected.",
      "A2. Open Products: the shop's products are listed with price and stock. Open Subscription: the plan is active, with its days and messages left.",
    ],
  },
  {
    title: "5. Part B: connect your Facebook Page",
    body: [
      "B1. On the dashboard press Connect Facebook Page. Facebook shows the permission dialog listing the permissions in section 2.",
      "B2. Continue and choose a Facebook Page that you manage. The dashboard then shows Connected with the Page name and photo.",
      "B3. In the manager window open Pages and View the Page. The Meta Connection card shows Connected, the Meta Page ID, the Page photo and the Business the Page belongs to with its verification status. Press Check connection: it runs a live check and shows Healthy when the Page is connected and its access token is valid.",
    ],
  },
  {
    title: "6. Part C: a customer orders on Messenger",
    body: [
      "C1. From a different Facebook account open your Page on Messenger and send “hi”. The assistant greets you.",
      "C2. Ask about a product from the Products list by name. The assistant answers with the product, its price and the stock.",
      "C3. Add it to the cart with the line the assistant gives you, then send “Place Order”. Fill in the form the assistant sends (name, phone, address, payment) and send it. You receive an order received message with an order number.",
      "C4. In the Page owner window open Orders. The order is waiting for review. Approve it and the customer receives the confirmation message in Messenger.",
    ],
  },
  {
    title: "7. Part D: disconnect",
    body: [
      "On the Page owner dashboard press Disconnect and confirm. The connection, its access token and the webhook subscription are removed, and both the dashboard and the manager's Page details show Not connected. You can connect again at any time with Part B.",
    ],
  },
  {
    title: "8. Data we keep",
    body: [
      `Recent messages of a conversation are kept in memory only, for at most ${MESSAGE_MEMORY_HOURS} hours after the last message, so the assistant can follow the conversation. Order records are deleted 24 hours after the order is placed. Customer details are saved only when the Page owner approves an order and only if the Page keeps the “Remember returning customers” switch on.`,
      <>Details are in the <a href="/privacy-policy">Privacy Policy</a>. A Page owner can remove {APP_NAME} from Facebook or delete the whole account, as described on the <a href="/data-deletion">Data Deletion</a> page and in the <a href="/terms-condition">Terms</a>.</>,
    ],
  },
  {
    title: "9. If something does not match",
    body: [
      "If a step does not behave as described here, please tell us in the review reply and we will fix it quickly.",
    ],
  },
];

function PasswordGate({ onUnlock }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { onUnlock(await unlockMetaReview(password)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <TextCard>
      <form onSubmit={submit} className="space-y-4 max-w-sm">
        <p className="text-sm font-semibold">This guide is for Meta’s App Review team. Enter the guide password you were given.</p>
        <input autoComplete="off" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Guide password"
          className="w-full rounded-xl border-2 border-[var(--ink)] bg-transparent px-4 py-2.5 text-sm font-semibold" />
        {error && <p className="text-sm font-bold text-rose-600">{error}</p>}
        <button type="submit" disabled={busy || !password} className="rounded-xl border-2 border-[var(--ink)] bg-[var(--spark)] px-5 py-2.5 text-sm font-black text-black disabled:opacity-50">
          {busy ? "Checking…" : "Open the guide"}
        </button>
      </form>
    </TextCard>
  );
}

export default function MetaReview() {
  const [logins, setLogins] = useState(null);
  return (
    <SiteShell>
      <PageTitle tag="Meta review" title="Review guide" note={`For Meta’s App Review team: how ${APP_NAME} works and how to test it`} />
      {!logins ? <PasswordGate onUnlock={setLogins} /> : (
        <TextCard>
          <div className="nx-prose">
            {buildSections(logins.manager, logins.page).map((section) => (
              <section key={section.title} className="scroll-mt-24">
                <h2>{section.title}</h2>
                {section.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </section>
            ))}
          </div>
        </TextCard>
      )}
    </SiteShell>
  );
}
