import { Link } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import { APP_NAME, SUPPORT_PAGE_URL, MESSAGE_RETENTION_DAYS, ERASE_COMMAND_EN } from "../constants/legal";

const EFFECTIVE_DATE = "October 7, 2026";

const SECTIONS = [
  {
    title: "1. Who This Policy Covers",
    body: [
      `This Privacy Policy explains how ${APP_NAME} ("we", "our", "the Company", "the platform") collects, uses, stores, and deletes data when it operates a Messenger automation service on behalf of a Facebook Page. It applies to every Page connected to the platform ("Page Owner", "You") and every customer who messages one of those Pages ("Customer", "End User").`,
      `${APP_NAME} is built for Facebook Page businesses operating in Bangladesh. The assistant understands and replies to customer messages in Bangla, English, and Banglish (romanized Bangla), and payment instructions reflect common local methods (bKash, Nagad, cash on delivery).`,
      `Page Owners connect their own Facebook Page through Facebook Login for Business. ${APP_NAME} requests these permissions: pages_show_list (to list the Pages you manage so you can choose one), pages_messaging (to receive and reply to customer messages), pages_manage_metadata (to subscribe the Page to message notifications) and business_management (to access Pages owned through a Business portfolio). The resulting Page access token is stored encrypted and used only to operate the assistant for that Page. If the Page is the primary Page of a Business Portfolio, we also store that business's ID, name and Meta verification status so the platform administrator can see which business runs the Page; nothing else is read from the portfolio. The Page Owner can disconnect at any time from the dashboard, or by removing ${APP_NAME} in Facebook Settings → Business Integrations.`,
      "By using the platform — as a Page Owner setting up an account, or as a Customer messaging a connected Page — you agree to the collection and use of information as described in this Policy.",
    ],
  },
  {
    title: "2. Definitions",
    body: [
      `"Personal Data" means any information that relates to an identified or identifiable individual — for example, a Customer's name, phone number, or delivery address submitted through an order.`,
      `"Service" means the ${APP_NAME} platform: the Messenger automation bot, the page-owner dashboard, and the admin panel.`,
      `"Service Provider" means a third-party company we use to help operate the Service (for example, our AI language-processing provider — see Section 6). Service Providers only process data on our instructions and for the purpose we specify.`,
    ],
  },
  {
    title: "3. Data We Collect From Customer Messages",
    body: [
      `When a Customer messages a connected Page, Meta delivers that message to our system through the Messenger Platform webhook so we can generate a reply. To follow the conversation and to troubleshoot delivery, the text of recent messages and replies is kept in our database for at most ${MESSAGE_RETENTION_DAYS} days after the Customer's last message, and is then deleted automatically.`,
      "The one exception: a Page Owner's administrator may turn on conversation logging for a specific Page — typically to diagnose a reported issue with the bot's replies. When this is active, that Page's owner sees a clear, persistent notice in their own dashboard stating that logging is on, for as long as it remains on. Logging is off by default for every Page and is never enabled silently.",
      "We do not use customer message content for advertising, and we do not sell Personal Data to any third party.",
    ],
  },
  {
    title: "4. Data We Collect For Orders",
    body: [
      "When a Customer completes an order through the bot (name, phone number, delivery address, and a payment reference they provide), that information is stored only long enough for the Page Owner to review and confirm the order. It is automatically and permanently deleted a fixed, short period after submission — this reflects that the platform is an order-relay tool, not a long-term customer records system.",
      "If an order is confirmed, a minimal record (customer name, phone, and address) may be retained against the Page so a returning Customer's next order can be pre-filled without asking them to retype it. A Page Owner's administrator can clear this stored information at any time.",
      "This data is collected for the sole current purpose described above — reviewing and fulfilling the order it relates to. We do not collect or retain this data for any purpose beyond what is described in this Policy.",
    ],
  },
  {
    title: "5. Data We Collect For Product Catalogs",
    body: [
      `Page Owners upload their own product information (name, description, price, images, and links) directly into the platform to build their catalog. This is business data the owner controls, not Personal Data about the owner's customers. Every uploaded product is visible to the owner in their dashboard, and the owner can delete any product at any time using the delete control on that product.`,
    ],
  },
  {
    title: "6. How We Use Third-Party AI Services",
    body: [
      "To understand a Customer's message and find the right product, the platform sends the relevant text to an AI language-processing Service Provider (OpenAI). Only what's needed to answer that specific message is sent — never a Customer's full message history, and never data unrelated to that request. The provider processes this data under its own data-use terms and does not use it to train models on our customers' behalf.",
      "This Service Provider may process data on servers located outside Bangladesh. Where this happens, the provider is contractually bound to protect the data under terms no less protective than this Policy.",
    ],
  },
  {
    title: "7. Cookies and Local Storage",
    body: [
      `The ${APP_NAME} dashboard (admin panel and page-owner panel) does not use tracking cookies. Signed-in sessions are kept using your browser's local storage, holding only a login token and basic display preferences needed to keep you signed in. This data stays on your device and is cleared when you sign out or clear your browser's site data.`,
      "We do not use third-party advertising cookies, analytics trackers, or cross-site tracking technology on the dashboard.",
    ],
  },
  {
    title: "8. What We Never Collect",
    body: [
      "We do not access, request, or store a Customer's Facebook profile, friends list, posts, or any Facebook data beyond the content of a message they send directly to a connected Page. We do not track Customers across other apps or websites, and we do not build advertising profiles from any data we process.",
    ],
  },
  {
    title: "9. Your Rights Over Your Data",
    body: [
      "Depending on your relationship to the platform, you may have the right to: request access to the Personal Data we hold about you; request that inaccurate data be corrected; request deletion of your data; and object to how we use it.",
      `To exercise any of these rights, follow the steps on our Data Deletion page (linked at the bottom of this page), message the ${APP_NAME} Facebook Page (${SUPPORT_PAGE_URL}), or contact the Page Owner directly if your request relates to a specific order. We will respond within 30 days and confirm once any requested deletion or correction is complete.`,
    ],
  },
  {
    title: "10. Data Deletion",
    body: [
      "Order data is deleted automatically on a fixed schedule (see Section 4) — no request is needed for this to happen.",
      `To delete everything we hold about you for a Page (orders, saved delivery address, conversation record), send "${ERASE_COMMAND_EN}" to that Page in Messenger. The deletion happens immediately and you receive a confirmation. Other ways to ask are described on our Data Deletion page.`,
      "Message text is deleted automatically as described in Section 3.",
      "A Page Owner may request deletion of their entire account and all associated data (products, orders on file, business profile) at any time by contacting the platform administrator.",
    ],
  },
  {
    title: "11. Data Security",
    body: [
      "Access tokens, credentials, and stored data are kept in access-controlled systems. Only the platform administrator and the relevant Page Owner can view a Page's own data — page owners cannot see another Page's customers, orders, or products.",
      "No method of electronic storage or transmission is completely secure. While we work to protect your data using commercially reasonable safeguards, we cannot guarantee absolute security.",
    ],
  },
  {
    title: "12. Usage and Diagnostic Data",
    body: [
      "When a Page Owner or administrator uses the dashboard or admin panel, our servers automatically log basic request metadata — the page requested, response status, response time, whether the request was signed in, and the request's IP address — for security and troubleshooting. This is standard server-operation logging, not behavioral tracking, and it is not used for advertising or profiling.",
      "This does not apply to Customer messages: those arrive through Meta's Messenger webhook, so any request-level IP address logged for that traffic belongs to Meta's servers relaying the message, not the Customer's own device.",
    ],
  },
  {
    title: "13. Children's Privacy",
    body: [
      "The platform is intended for business use by adult Page Owners and their customers. We do not knowingly collect Personal Data from anyone under the age of 18. If you believe a child has provided us with Personal Data (for example, through an order form), contact us and we will delete it.",
    ],
  },
  {
    title: "14. Links to Other Sites",
    body: [
      "The bot may share links to a Page's own Facebook page, individual product posts, or a Page Owner's external website. This Policy does not apply to those third-party destinations. We encourage you to review the privacy practices of any site you visit.",
    ],
  },
  {
    title: "15. Governing Law",
    body: [
      "This Policy and any dispute arising from it are governed by the laws of Bangladesh, without regard to its conflict-of-law provisions.",
    ],
  },
  {
    title: "16. Changes to This Policy",
    body: [
      "We may update this Privacy Policy as the platform's features change. Material changes will be reflected here with an updated effective date, and where appropriate, communicated through the page owner dashboard. Continued use of the Service after an update constitutes acceptance of the revised Policy.",
    ],
  },
  {
    title: "17. Contact",
    body: [
      `For questions about this Privacy Policy or to make a data request, message the ${APP_NAME} Facebook Page (${SUPPORT_PAGE_URL}). Page Owners can also use the support channel listed in their dashboard.`,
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
