import SiteShell, { PageTitle, TextCard } from "../components/SiteShell";
import { APP_NAME, MESSAGE_MEMORY_HOURS } from "../constants/legal";

// Public guide for Meta's App Review team: what the app does, why each permission is requested and how to test it.
// Sign-in details are not published here; they are given to reviewers in the submission's reviewer instructions.
const SECTIONS = [
  {
    title: "1. What the app does",
    body: [
      `${APP_NAME} is an assistant for shops that sell through a Facebook Page. A shop owner (the Page owner) connects their own Facebook Page. Customers who message that Page on Messenger get answers about the shop's products and can place an order. The Page owner reviews and approves every order.`,
      "Only Page owners and the people who manage Pages for them sign in to the app. Customers only use Messenger and never sign in.",
    ],
  },
  {
    title: "2. Permissions and where each one is used",
    body: [
      "pages_show_list: after the Page owner signs in with Facebook, we list the Pages they manage so they can choose the one to connect.",
      "pages_manage_metadata: once a Page is chosen, we subscribe that Page to our webhook so we receive its Messenger messages. It is removed again when the owner disconnects.",
      "pages_messaging: we reply to customers who message the connected Page (product answers, cart, order form, order confirmation). We only reply inside the messaging window the customer opened.",
      "business_management: we read which Business the connected Page belongs to and whether it is verified, and show it in the Meta Connection card.",
      "public_profile: the name and ID of the person who signs in, to tie the connection to their account.",
    ],
  },
  {
    title: "3. How to test, step by step",
    body: [
      "Step 1. Go to the sign-in page of the app and sign in with the Page owner account given in the reviewer instructions of the submission.",
      "Step 2. On the dashboard press Connect Facebook Page. Facebook shows the permission dialog; continue and choose a Page you manage. The dashboard then shows Connected. If the demo Page is already connected, press Disconnect first and connect your own Page.",
      "Step 3. Open your Page on Messenger from a different account and send “hi”. The assistant greets you. Ask about a product (for example “soybean oil ache?”) and it lists matching products with prices.",
      "Step 4. Add a product to the cart with the line the assistant gives you, then send “Place Order”. Fill in the form the assistant sends (name, phone, address, payment) and send it. You receive an order received message with an order number.",
      "Step 5. In the Page owner dashboard open Orders. The order is waiting for review. Approve it and the customer receives the confirmation message.",
      "Step 6. In the Page details of the manager account (second login in the reviewer instructions) the Meta Connection card shows the connected Page, its Meta Page ID and its Business with the verification status. Press Check connection to run a live check; it shows Healthy when the Page is connected and the webhook subscription is active.",
      "Step 7. Press Disconnect on the Page owner dashboard. The connection, its access token and the webhook subscription are removed and the dashboard shows Not connected.",
    ],
  },
  {
    title: "4. Data we keep",
    body: [
      `Recent messages of a conversation are kept in memory only, for at most ${MESSAGE_MEMORY_HOURS} hours after the last message, so the assistant can follow the conversation. Order records are deleted 24 hours after the order is placed. Customer details are saved only when the Page owner approves an order and only if the Page keeps the “Remember returning customers” switch on.`,
      <>Details are in the <a href="/privacy-policy">Privacy Policy</a>. A Page owner can remove {APP_NAME} from Facebook or delete the whole account, as described on the <a href="/data-deletion">Data Deletion</a> page and in the <a href="/terms-condition">Terms</a>.</>,
    ],
  },
  {
    title: "5. If something does not match",
    body: [
      "If a step does not behave as described here, please tell us in the review reply and we will fix it quickly.",
    ],
  },
];

export default function MetaReview() {
  return (
    <SiteShell>
      <PageTitle tag="Meta review" title="Review guide" note={`For Meta’s App Review team: how ${APP_NAME} works and how to test it`} />
      <TextCard>
        <div className="nx-prose">
          {SECTIONS.map((section) => (
            <section key={section.title} className="scroll-mt-24">
              <h2>{section.title}</h2>
              {section.body.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
      </TextCard>
    </SiteShell>
  );
}
