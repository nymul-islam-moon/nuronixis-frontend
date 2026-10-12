import { Link } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import {
  APP_NAME, LEGAL_NAME, WEBSITE_URL, CONTACT_EMAIL, CONTACT_ADDRESS, SUPPORT_PAGE_URL,
  MESSAGE_RETENTION_DAYS, ORDER_RETENTION_HOURS, PHRASE_CACHE_DAYS, ERASE_COMMAND_EN,
} from "../constants/legal";

const EFFECTIVE_DATE = "October 12, 2026";

const SUMMARY = [
  `${APP_NAME} is an AI assistant that answers customer messages for Facebook Pages (shops) in Bangladesh and helps turn them into orders.`,
  "Each shop (Page Owner) decides how its customers' data is used; we process it on the shop's behalf. Meta is separately responsible for Messenger itself.",
  `We store customer messages for up to ${MESSAGE_RETENTION_DAYS} days and order details for about ${ORDER_RETENTION_HOURS} hours, then delete them automatically.`,
  "Message text is processed by our AI provider (OpenAI) to understand it and write a reply.",
  "Every shop's data is kept separate. We never sell personal data and never use it for advertising.",
  `Customers can delete their data instantly by sending "${ERASE_COMMAND_EN}" to the shop in Messenger.`,
];

const SECTIONS = [
  {
    title: "1. About This Policy",
    body: [
      `This Privacy Policy explains how ${LEGAL_NAME}, based in ${CONTACT_ADDRESS} ("${APP_NAME}", "we", "us", "our"), collects, uses, shares, stores and deletes information when providing the ${APP_NAME} service (the "Service"): the Messenger assistant, the Page Owner dashboard, the admin panel and the website ${WEBSITE_URL}.`,
      `It applies to businesses that connect a Facebook Page to the Service ("Page Owners") and to people who send messages to those Pages ("Customers"). The summary at the top of this page is a short overview; the sections below are the complete Policy.`,
      `By using the Service — as a Page Owner, or as a Customer messaging a Page that uses ${APP_NAME} — you acknowledge the practices described in this Policy. If you do not agree, please do not use the Service.`,
    ],
  },
  {
    title: "2. Who Is Responsible for Your Data",
    body: [
      `For Customer data (messages, orders, delivery details), the Page Owner whose Page you message is the business that decides why and how that data is used (the "data controller"). ${APP_NAME} processes that data on the Page Owner's behalf and according to their settings and instructions (as "data processor"). Questions about how a particular shop uses your order or contact details should first be directed to that shop.`,
      `For Page Owner account data (login, business profile, subscription, connection details), ${APP_NAME} is the data controller.`,
      "Messenger is a Meta product. When you use Messenger, Meta Platforms, Inc. and its affiliates collect and process your information independently under Meta's own Privacy Policy and Terms, which we do not control. We receive only what Meta delivers to us through the Messenger Platform for a Page that uses our Service.",
    ],
  },
  {
    title: "3. Definitions",
    body: [
      `"Personal Data" means information relating to an identified or identifiable person, such as a name, phone number or delivery address. "PSID" (Page-scoped ID) is the identifier Meta assigns to a person for one specific Page; it cannot be used to identify that person on other Pages or elsewhere on Facebook.`,
      `"Service Provider" means a company that processes data for us to help run the Service (see Section 9).`,
    ],
  },
  {
    title: "4. Information We Collect About Page Owners",
    body: [
      "Account information: your login username and password (stored only as a one-way hash), and the subscription plan, payments and usage limits associated with your account.",
      "Business information you enter: business name, business address, contact phone, delivery areas and charges, delivery time, accepted payment methods and their numbers, business type, and settings that control how the assistant behaves.",
      "Catalog content: products, descriptions, prices, stock, images and links that you upload or import.",
      "Facebook connection information, received through Facebook Login for Business with your permission: the ID, name and link of the Facebook Page you choose; a Page access token (stored encrypted); your Facebook user ID for our app (used to process Meta deauthorization and data-deletion requests); and, when the Page is the primary Page of a Business Portfolio, that business's ID, name and Meta verification status.",
      "Usage and technical information: when you use the dashboard, our servers record request metadata such as the page requested, time, response status and IP address, for security and troubleshooting.",
    ],
  },
  {
    title: "5. Information We Collect About Customers",
    body: [
      "Messages: when you message a Page that uses the Service, Meta delivers the message to us together with your PSID. We store the message text, the assistant's replies and the recent context of the conversation (for example, products you were shown and the current step of an order) so that the assistant can follow the conversation.",
      "Order details you provide: name, phone number, delivery address (district, upazila, area, post code, street address, landmark), payment method, payment phone number and transaction ID, and the items and totals of the order.",
      "Saved checkout details: after the shop confirms an order, your name, phone number and address may be saved for that shop only, so your next order with that shop can be pre-filled.",
      "Back-in-stock requests: if you ask to be told when an out-of-stock product returns, we record that request for that shop.",
      "We do not request or receive your Facebook profile, friends, posts, photos or any Facebook data other than what you send in your conversation with the Page.",
    ],
  },
  {
    title: "6. How We Use Information",
    body: [
      "To provide the Service: understanding customer messages, finding products, answering questions about the shop, collecting order details, notifying shops of orders, sending replies and back-in-stock messages, and operating the Page Owner dashboard.",
      "To improve and maintain the Service: measuring and improving reply accuracy, speed and the overall customer experience, diagnosing errors, and keeping a cache of common general phrases (Section 7).",
      "To keep the Service safe: preventing abuse, spam and fraud, securing accounts and enforcing our Terms.",
      "To manage accounts and billing: subscriptions, usage limits, payments and support.",
      "To meet legal obligations: complying with applicable law, lawful requests and Meta's Platform Terms.",
      "We do not use Personal Data for advertising, we do not build advertising or marketing profiles, and we do not sell Personal Data.",
    ],
  },
  {
    title: "7. Separation Between Shops, and the Shared Phrase Cache",
    body: [
      "Each shop's Customers, conversations, orders, saved details and products are kept separate. One shop cannot see another shop's data, and Customer data from one shop is never used to serve or profile Customers of another shop.",
      `The single exception is an anonymous phrase cache: short, general messages (for example, a greeting or "who are you?") and the assistant's general reply to them may be stored without any PSID, name, shop or other identifier, and reused to answer the same general phrase faster for any shop. Messages about products, orders, checkout or complaints are never placed in this cache. Entries that are not used for ${PHRASE_CACHE_DAYS} days are removed.`,
    ],
  },
  {
    title: "8. Artificial Intelligence Processing",
    body: [
      "The Service uses artificial intelligence to understand messages and produce replies. To do this, the text of the customer's current message, a limited number of recent messages from the same conversation, and the shop's relevant product and business information are sent to our AI Service Provider, OpenAI.",
      "OpenAI processes this data under its own business terms and security measures, which state that data sent through its API is not used to train its models by default. AI-generated replies are produced automatically and may occasionally be inaccurate; shops remain responsible for checking orders, prices and payments.",
    ],
  },
  {
    title: "9. How Information Is Shared",
    body: [
      "With the Page Owner: Customer messages, orders and order details are available to the shop that the Customer messaged, so the shop can fulfil orders and provide support.",
      "With Meta: replies and Page settings are sent through Meta's Messenger Platform and Graph API in order to operate the Service.",
      "With Service Providers that help us run the Service: AI processing (OpenAI), server hosting, and network security and delivery (Cloudflare). They may use the data only to provide their services to us, under their own terms and safeguards.",
      "For legal reasons: when required by law, court order or government request, or when needed to protect the rights, property or safety of our users, the public or us.",
      `In a business transfer: if ${APP_NAME} is involved in a merger, acquisition or sale of assets, information may be transferred as part of that transaction, subject to this Policy.`,
      "We do not sell Personal Data and do not share it with third parties for their own marketing.",
    ],
  },
  {
    title: "10. International Data Transfers",
    body: [
      "Some of our Service Providers, including our AI provider and Meta, process data on servers outside Bangladesh. By using the Service, you understand that information may be transferred to and processed in other countries, where it is protected by the providers' own security measures and contractual terms.",
    ],
  },
  {
    title: "11. How Long We Keep Information",
    body: [
      `Customer messages and conversation context: deleted automatically ${MESSAGE_RETENTION_DAYS} days after the customer's last message.`,
      `Order details (name, phone, address, payment reference): deleted automatically about ${ORDER_RETENTION_HOURS} hours after the order is submitted.`,
      "Saved checkout details and back-in-stock requests: kept until the shop clears them, the customer deletes them, or the shop's account is deleted.",
      `Anonymous phrase cache: entries unused for ${PHRASE_CACHE_DAYS} days are removed.`,
      "Page Owner account, business and catalog data: kept while the account is active and deleted when the account is closed, except where we must keep limited records (for example billing records) to meet legal obligations.",
      "Facebook connection data: the Page access token and Facebook user ID are erased when the Page is disconnected, when the app is removed in Facebook settings, or when Meta sends us a data-deletion request.",
      "Diagnostic conversation logging: off by default. A platform administrator may switch it on for a specific Page to investigate a problem; the shop sees a clear notice in its dashboard for as long as it is on.",
    ],
  },
  {
    title: "12. Security",
    body: [
      "We use reasonable technical and organisational measures to protect information, including encrypted connections (HTTPS), encryption of Page access tokens and app secrets at rest, hashed passwords, access controls that limit each shop to its own data, and automatic deletion on the schedules above.",
      "No method of transmission over the internet or of electronic storage is completely secure. We cannot guarantee absolute security, and we are not responsible for incidents that occur within systems operated by Meta, our Service Providers or other third parties, which are governed by their own security measures. If we become aware of a security incident affecting Personal Data held by us, we will act to contain it and notify affected Page Owners where required by law.",
    ],
  },
  {
    title: "13. Your Rights and Choices",
    body: [
      "Depending on applicable law, you may ask to access, correct or delete your Personal Data, or object to certain processing.",
      `Customers can delete everything stored about them for a shop at any time by sending "${ERASE_COMMAND_EN}" to that Page in Messenger (see our Data Deletion page). For questions about a specific order, contact the shop directly.`,
      "Page Owners can edit their business and catalog information in the dashboard, disconnect their Facebook Page from the dashboard or in Facebook Settings → Business Integrations, and ask us to close their account.",
      `You can also contact us at ${CONTACT_EMAIL}. We respond within 30 days.`,
    ],
  },
  {
    title: "14. Facebook Login, Deauthorization and Data Deletion Requests",
    body: [
      `Page Owners connect their Page through Facebook Login for Business. ${APP_NAME} requests: pages_show_list (to list the Pages you manage so you can choose one), pages_messaging (to receive and reply to customer messages), pages_manage_metadata (to subscribe the Page to message notifications) and business_management (to support Pages owned through a Business Portfolio and to read that business's name and verification status).`,
      `If you remove ${APP_NAME} in Facebook Settings, Meta notifies us and we immediately disconnect your Pages and erase their access tokens. If you send a data-deletion request through Facebook, we also remove the link to your Facebook account and give you a confirmation code you can check on our Data Deletion page.`,
    ],
  },
  {
    title: "15. Cookies and Local Storage",
    body: [
      "The dashboard does not use advertising or tracking cookies. It stores a login token and display preferences (such as the theme) in your browser's local storage to keep you signed in. This stays on your device and is removed when you sign out or clear your browser data.",
    ],
  },
  {
    title: "16. Children",
    body: [
      "The Service is intended for businesses and their adult customers. We do not knowingly collect Personal Data from children under 18. If you believe a child has provided Personal Data through the Service, contact us and we will delete it.",
    ],
  },
  {
    title: "17. Third-Party Links and Services",
    body: [
      "The assistant may share links to a shop's Facebook Page, product posts or website. Their content and privacy practices are governed by their own policies, not this one.",
    ],
  },
  {
    title: "18. Changes to This Policy",
    body: [
      "We may update this Policy as the Service changes or as the law requires. We will post the updated Policy here with a new effective date and, for material changes, notify Page Owners through the dashboard. Continued use of the Service after an update means you accept the updated Policy.",
    ],
  },
  {
    title: "19. Governing Law",
    body: [
      "This Policy is governed by the laws of the People's Republic of Bangladesh.",
    ],
  },
  {
    title: "20. Contact Us",
    body: [
      `${LEGAL_NAME}, ${CONTACT_ADDRESS}. Email: ${CONTACT_EMAIL}. Facebook: ${SUPPORT_PAGE_URL}.`,
    ],
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src="/nuronixis-logo.png" className="w-10 h-10 rounded-full object-cover shadow-sm" alt={APP_NAME} />
            <span className="text-lg font-bold text-gray-900 dark:text-white">{APP_NAME}</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-gray-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-4 text-base text-gray-500 dark:text-gray-400">
            Effective from {EFFECTIVE_DATE}
          </p>
        </div>

        <div className="mb-12 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-800/40">
          <h2 className="text-base font-bold text-gray-900 dark:text-white mb-3">Summary</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            {SUMMARY.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">This summary is for convenience. The full text below is what applies.</p>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none">
          <div className="space-y-10">
            {SECTIONS.map((section) => (
              <section key={section.title} className="scroll-mt-20">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  {section.title}
                </h2>
                <div className="space-y-4">
                  {section.body.map((paragraph, idx) => (
                    <p key={idx} className="text-base leading-relaxed text-gray-600 dark:text-gray-300">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/nuronixis-logo.png" className="w-8 h-8 rounded-full object-cover shadow-sm" alt={APP_NAME} />
            <span className="text-sm text-gray-500 dark:text-gray-400">
              © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
            <Link to="/privacy-policy" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
              Privacy Policy
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms-of-service" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
              Terms of Service
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/data-deletion" className="hover:text-gray-600 dark:hover:text-gray-300 hover:underline">
              Data Deletion
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
