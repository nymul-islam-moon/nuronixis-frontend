import SiteShell, { PageTitle, TextCard } from "../components/SiteShell";
import { APP_NAME, MESSAGE_MEMORY_HOURS } from "../constants/legal";
import { REVIEW_MANAGER, REVIEW_PAGE, REVIEW_PLAN } from "../constants/metaReview";

const SITE = "https://nuronixis.com";

// Public guide for Meta's App Review team: what the app does, why each permission is requested and how to test it.
// The demo sign-ins come from constants/metaReview.js.
const SECTIONS = [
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
      <>Manager account (sign in at <a href="/auth/admin-secure-panel">{SITE}/auth/admin-secure-panel</a>): email <strong>{REVIEW_MANAGER.email}</strong>, password <strong>{REVIEW_MANAGER.password}</strong>. Complete the human check on the sign-in screen first.</>,
      <>Page owner account (sign in at <a href="/page/login">{SITE}/page/login</a>): username <strong>{REVIEW_PAGE.username}</strong>, password <strong>{REVIEW_PAGE.password}</strong>. You create this account yourself in Part A below.</>,
      "Using two browser windows side by side, one for the manager and one for the Page owner, makes the steps easier to follow.",
    ],
  },
  {
    title: "4. Part A: the manager sets up a Page",
    body: [
      "A1. Sign in as the manager. You land on Pages. The list is empty.",
      <>A2. Press <strong>Register Page</strong>. Enter the username <strong>{REVIEW_PAGE.username}</strong> and the password <strong>{REVIEW_PAGE.password}</strong>, then press Register. The Page appears in the list with the status Pending, because no Facebook Page is connected yet.</>,
      "A3. Open the Page with View. The Meta Connection card says Not connected. The Subscription card says there is no plan.",
      <>A4. In the Subscription card press <strong>Request a plan</strong>. Choose the package ({REVIEW_PLAN}), enter 100 for the number of products, fill in the payment fields with any sample values (for example bKash, transaction ID REVIEW001, amount 100) and press Send request.</>,
      "A5. Our team approves plan requests. During the review we do this within a few minutes. Open My Requests to watch the request change from Pending to Approved, then reload the Page: the Subscription card shows the plan, the days left and the messages left.",
    ],
  },
  {
    title: "5. Part B: the Page owner adds products",
    body: [
      <>B1. In the second window open <a href="/page/login">{SITE}/page/login</a> and sign in with the Page owner username and password above. If the business form appears, fill in the shop name, a contact phone with 11 digits and the other required fields, and save.</>,
      <>B2. Open <strong>Products</strong> and press <strong>Upload Product</strong>. Add a few products with a name, a post link (any web address), a price and a quantity, pressing <strong>Add Product</strong> for each. You can also import many at once with the CSV import on the same screen.</>,
      <>B3. Press <strong>Send All Pending</strong>. The products move to In Review. Our team approves them within a few minutes; they then appear under Products as live, and the manager sees them in the Products table of the Page details.</>,
    ],
  },
  {
    title: "6. Part C: connect the Facebook Page",
    body: [
      "C1. On the Page owner dashboard press Connect Facebook Page. Facebook shows the permission dialog listing the permissions in section 2.",
      "C2. Continue and choose a Facebook Page that you manage. The dashboard then shows Connected with the Page name and photo.",
      "C3. In the manager window reload the Page details. The Meta Connection card shows Connected, the Meta Page ID, the Page photo and the Business the Page belongs to with its verification status. Press Check connection: it runs a live check and shows Healthy when the Page is connected and its access token is valid.",
    ],
  },
  {
    title: "7. Part D: a customer orders on Messenger",
    body: [
      "D1. From a different Facebook account open your Page on Messenger and send “hi”. The assistant greets you.",
      "D2. Ask about one of the products you added, by name. The assistant answers with the product, its price and the stock.",
      "D3. Add it to the cart with the line the assistant gives you, then send “Place Order”. Fill in the form the assistant sends (name, phone, address, payment) and send it. You receive an order received message with an order number.",
      "D4. In the Page owner window open Orders. The order is waiting for review. Approve it and the customer receives the confirmation message in Messenger.",
    ],
  },
  {
    title: "8. Part E: disconnect",
    body: [
      "On the Page owner dashboard press Disconnect and confirm. The connection, its access token and the webhook subscription are removed, and both the dashboard and the manager's Page details show Not connected. You can connect again at any time with Part C.",
    ],
  },
  {
    title: "9. Data we keep",
    body: [
      `Recent messages of a conversation are kept in memory only, for at most ${MESSAGE_MEMORY_HOURS} hours after the last message, so the assistant can follow the conversation. Order records are deleted 24 hours after the order is placed. Customer details are saved only when the Page owner approves an order and only if the Page keeps the “Remember returning customers” switch on.`,
      <>Details are in the <a href="/privacy-policy">Privacy Policy</a>. A Page owner can remove {APP_NAME} from Facebook or delete the whole account, as described on the <a href="/data-deletion">Data Deletion</a> page and in the <a href="/terms-condition">Terms</a>.</>,
    ],
  },
  {
    title: "10. If something does not match",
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
