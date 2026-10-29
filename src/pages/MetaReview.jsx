import { useState } from "react";
import { unlockMetaReview } from "../api";
import { PasswordToggle } from "../components/PasswordToggle";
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
    title: "3. Please watch the video first",
    body: [
      `Until Meta approves the permissions requested for ${APP_NAME}, only people who have a role on the app can connect a Page and message it. Because of this, the flow is shown in the screencast we submitted: signing in, the Facebook permission screen, the connected state in both panels, and a customer messaging the Page and getting the assistant’s product answers.`,
      "The panels below are already set up with the same demo data so you can see the result. They are for viewing and match the video.",
    ],
  },
  {
    title: "4. Sign-in details for the review",
    body: [
      <>Page owner account (sign in at <a href="/page/login">{SITE}/page/login</a>): username <strong>{REVIEW_PAGE.username}</strong>, password <strong>{REVIEW_PAGE.password}</strong>.</>,
      <>Manager account (sign in at <a href="/auth/admin-secure-panel">{SITE}/auth/admin-secure-panel</a>): email <strong>{REVIEW_MANAGER.email}</strong>, password <strong>{REVIEW_MANAGER.password}</strong>. Complete the human check on the sign-in screen first.</>,
      "Using two browser windows side by side, one for the manager and one for the Page owner, makes it easier to follow.",
    ],
  },
  {
    title: "5. Part A: the Page owner panel",
    body: [
      "A1. Sign in as the Page owner. The dashboard shows the Facebook connection with the Page name and photo.",
      "A2. Open Products: the shop's products are listed with price and stock. Open Subscription: the plan is active, with its days and messages left.",
    ],
  },
  {
    title: "6. Part B: the manager panel and the connection",
    body: [
      "B1. Sign in as the manager and open Pages. The Page is listed as Connected.",
      "B2. View the Page. The Meta Connection card shows Connected, the Meta Page ID, the Page photo and the Business the Page belongs to with its verification status.",
      "B3. Press Check connection. It runs a live check and shows Healthy when the Page is connected and its access token is valid.",
    ],
  },
  {
    title: "7. What the video shows on Messenger",
    body: [
      "From a different Facebook account a customer messages the Page: asking for a toilet cleaner or a cooking oil by name gets the product, its price, the stock and a link, together with the line the customer sends to add it to the cart.",
      "Ordering works the same way in Messenger: the customer adds the product with that line, sends “Place Order”, fills in the form the assistant sends (name, phone, address, payment) and receives an order number. The Page owner approves each order under Orders, and the customer then receives the confirmation. This ordering step is not part of the video.",
      "The Page owner can also press Disconnect at any time, which removes the connection, the access token and the webhook subscription. Please do not press it during the review.",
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
  const [showPassword, setShowPassword] = useState(false);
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
        <div className="relative">
          <input autoComplete="off" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Guide password"
            className="w-full rounded-xl border-2 border-[var(--ink)] bg-transparent py-2.5 pl-4 pr-11 text-sm font-semibold" />
          <PasswordToggle showPassword={showPassword} onToggle={() => setShowPassword((v) => !v)} useIcons={true} />
        </div>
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
