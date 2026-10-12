import { Link } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import {
  APP_NAME, LEGAL_NAME, WEBSITE_URL, CONTACT_EMAIL, CONTACT_ADDRESS, SUPPORT_PAGE_URL, ERASE_COMMAND_EN,
} from "../constants/legal";

const EFFECTIVE_DATE = "October 12, 2026";

const SUMMARY = [
  `These Terms are the agreement between your business (the Page Owner) and ${LEGAL_NAME} for using ${APP_NAME}.`,
  "You are responsible for your Page, your products, prices, orders, payments and your relationship with your customers.",
  "AI replies are automatic and can be wrong — check orders and payments before you fulfil them.",
  "The Service depends on Meta and other third parties; we are not responsible for their outages, decisions or systems.",
  "The Service is provided \"as is\"; our liability is limited as described in Section 16.",
  "These Terms are governed by the laws of Bangladesh, with the courts of Dhaka having jurisdiction.",
];

const SECTIONS = [
  {
    title: "1. Agreement",
    body: [
      `These Terms of Service ("Terms") form a binding agreement between you and ${LEGAL_NAME}, ${CONTACT_ADDRESS} ("${APP_NAME}", "we", "us", "our"). They govern your access to and use of the ${APP_NAME} service, including the Messenger assistant, the Page Owner dashboard and the website ${WEBSITE_URL} (together, the "Service").`,
      "By creating an account, connecting a Facebook Page or otherwise using the Service, you confirm that you have read and accept these Terms and our Privacy Policy. If you use the Service on behalf of a business, you confirm that you are authorised to bind that business, and \"you\" refers to that business.",
    ],
  },
  {
    title: "2. Definitions",
    body: [
      `"Page Owner" means the business or person that uses the Service for a Facebook Page. "Customer" means a person who messages a Page that uses the Service. "Content" means information you or your Customers provide, including products, prices, images, business details and messages. "Meta" means Meta Platforms, Inc. and its affiliates, including Facebook and Messenger.`,
    ],
  },
  {
    title: "3. The Service",
    body: [
      `${APP_NAME} is an AI-assisted tool that replies to Customer messages on your Page in Bangla, English and Banglish, presents your products, answers questions using your business information, collects order details and notifies you of orders.`,
      `${APP_NAME} is not a payment processor, courier, marketplace, seller or party to any sale. Every sale is a contract between you and your Customer. We may change, add or remove features of the Service at any time.`,
    ],
  },
  {
    title: "4. Eligibility and Accounts",
    body: [
      "You must be at least 18 years old and able to enter into a binding contract. Accounts are created by the platform administrator; you must keep your login details confidential and you are responsible for all activity under your account. Tell us immediately at the contact details below if you suspect unauthorised access.",
    ],
  },
  {
    title: "5. Connecting Your Facebook Page",
    body: [
      `You connect your Page through Facebook Login for Business and must have the right to manage that Page. By connecting, you authorise ${APP_NAME} to receive messages sent to the Page, reply on the Page's behalf and manage the Page's message notifications as needed to provide the Service.`,
      `You must comply with Meta's Terms, Commerce Policies, Messenger Platform Policies and Community Standards. Meta may limit, suspend or change the Messenger Platform, your Page or our access at any time; we are not responsible for such actions. You can disconnect at any time from the dashboard or by removing ${APP_NAME} in Facebook Settings → Business Integrations.`,
    ],
  },
  {
    title: "6. Your Responsibilities",
    body: [
      "You are solely responsible for: the accuracy and legality of your products, descriptions, prices, stock, delivery charges and business information; fulfilling, delivering, cancelling and refunding orders; verifying every payment before shipping; and all communication and disputes with your Customers.",
      "You are responsible for informing your Customers how their information is handled — including that an automated assistant answers messages — and for having a lawful basis to process their information, as required by applicable law.",
      "You must review orders created through the assistant before fulfilling them and must not rely solely on automated replies for prices, availability, payment status or commitments to Customers.",
    ],
  },
  {
    title: "7. Customer Data and Data Processing",
    body: [
      `As between you and us, you are the controller of your Customers' data, and ${APP_NAME} processes it on your behalf to provide the Service, as described in our Privacy Policy. We will: process Customer data only to provide, secure and improve the Service and as required by law; keep each Page's Customer data separate from other Pages; use reasonable security measures; require our Service Providers to protect the data; and delete Customer data on the schedules set out in our Privacy Policy.`,
      `You authorise us to use the Service Providers listed in our Privacy Policy (including Meta, OpenAI, hosting and Cloudflare), whose processing is governed by their own terms and safeguards. You are responsible for responding to your Customers' requests about orders; Customers may also delete their data directly by sending "${ERASE_COMMAND_EN}" to your Page.`,
    ],
  },
  {
    title: "8. Artificial Intelligence",
    body: [
      "Replies are generated automatically by artificial intelligence based on your Content and the Customer's messages. AI output can be inaccurate, incomplete or inappropriate. You accept that we do not guarantee the accuracy of any reply and that you are responsible for configuring your business information correctly and checking orders before acting on them.",
    ],
  },
  {
    title: "9. Subscriptions, Fees and Payment",
    body: [
      "Use of the Service requires an active subscription package assigned by the platform administrator. Packages include limits such as message allowance, product slots and duration. When a package expires or its limits are reached, the assistant may stop replying until the package is renewed or topped up.",
      "Fees are payable in advance as agreed with us. Except where required by law, fees already paid are non-refundable, including for unused periods, messages or slots. We may change prices or packages for future periods with notice.",
    ],
  },
  {
    title: "10. Payments Between You and Your Customers",
    body: [
      "The assistant relays the payment instructions you configure (for example bKash, Nagad or cash on delivery) and records the transaction ID or payment number a Customer provides. We do not receive, hold, verify or guarantee any payment between you and your Customers.",
    ],
  },
  {
    title: "11. Acceptable Use",
    body: [
      "You must not use the Service to: sell illegal, counterfeit, prohibited or restricted goods; mislead or defraud Customers; send spam or unsolicited promotional messages; infringe anyone's rights; collect data you have no right to collect; interfere with, overload, scrape, copy or reverse-engineer the Service; or violate Meta's policies or any law.",
    ],
  },
  {
    title: "12. Intellectual Property",
    body: [
      `${APP_NAME}, its software, design, models, prompts and documentation are owned by us or our licensors. You receive a limited, non-exclusive, non-transferable right to use the Service during your subscription.`,
      "You keep ownership of your Content. You grant us a worldwide, non-exclusive, royalty-free licence to host, store, process, display and transmit your Content as needed to provide, secure and improve the Service. You confirm you have the rights needed to grant this licence.",
    ],
  },
  {
    title: "13. Third-Party Services",
    body: [
      "The Service depends on third-party services we do not control, including Meta's platforms, our AI provider, hosting and network providers, and payment apps used by your Customers. Their availability, changes, policies, security and data practices are their own responsibility and are governed by their own terms. We are not liable for any loss arising from a third-party service, including outages, rate limits, policy enforcement, account restrictions or security incidents in their systems.",
    ],
  },
  {
    title: "14. Suspension and Termination",
    body: [
      "We may suspend or terminate your access, with or without notice, if you breach these Terms or Meta's policies, fail to pay, create risk or legal exposure for us or others, or if required by Meta or by law. You may stop using the Service and ask us to close your account at any time.",
      "On termination, the assistant stops replying on your Page, your Page is disconnected, and your data is deleted as described in our Privacy Policy. Sections that by their nature should survive termination — including Customer Data, Intellectual Property, Disclaimers, Limitation of Liability, Indemnity and Governing Law — continue to apply.",
    ],
  },
  {
    title: "15. Disclaimer of Warranties",
    body: [
      `The Service is provided "as is" and "as available". To the fullest extent permitted by law, we disclaim all warranties, express or implied, including warranties of merchantability, fitness for a particular purpose, non-infringement, accuracy and uninterrupted or error-free operation. We do not warrant that the Service will meet your requirements, increase your sales, or that messages will always be received, answered or delivered.`,
    ],
  },
  {
    title: "16. Limitation of Liability",
    body: [
      "To the fullest extent permitted by law, we will not be liable for any indirect, incidental, special, consequential or punitive damages, or for any loss of profits, sales, revenue, data, goodwill or business opportunity, arising from or related to the Service, even if we were advised of the possibility.",
      "Our total liability for all claims arising from or related to the Service or these Terms is limited to the fees you paid us for the Service in the twelve (12) months before the event giving rise to the claim. Nothing in these Terms limits liability that cannot be limited under applicable law.",
    ],
  },
  {
    title: "17. Indemnity",
    body: [
      "You will defend, indemnify and hold harmless us and our owners, staff and contractors from any claims, losses, damages, fines, costs and expenses (including reasonable legal fees) arising from your products, Content, orders, payments, dealings with your Customers, use of the Service, breach of these Terms, or violation of any law or third-party right.",
    ],
  },
  {
    title: "18. Force Majeure",
    body: [
      "We are not responsible for any delay or failure caused by events beyond our reasonable control, including internet or power failures, outages of Meta or other third-party services, natural disasters, government actions, strikes or civil unrest.",
    ],
  },
  {
    title: "19. Changes to These Terms",
    body: [
      "We may update these Terms from time to time. We will post the updated Terms here with a new effective date and notify Page Owners of material changes through the dashboard. Continued use of the Service after the changes take effect means you accept them.",
    ],
  },
  {
    title: "20. Governing Law and Disputes",
    body: [
      `These Terms are governed by the laws of the People's Republic of Bangladesh. Please contact us first at ${CONTACT_EMAIL} so we can try to resolve any dispute informally within 30 days. If it cannot be resolved, the courts of Dhaka, Bangladesh have exclusive jurisdiction.`,
    ],
  },
  {
    title: "21. General",
    body: [
      "These Terms and our Privacy Policy are the entire agreement between you and us about the Service. If any provision is found unenforceable, the rest remain in effect. Our failure to enforce a provision is not a waiver. You may not assign these Terms without our consent; we may assign them in connection with a merger, acquisition or sale of assets.",
    ],
  },
  {
    title: "22. Contact Us",
    body: [
      `${LEGAL_NAME}, ${CONTACT_ADDRESS}. Email: ${CONTACT_EMAIL}. Facebook: ${SUPPORT_PAGE_URL}.`,
    ],
  },
];

export default function TermsCondition() {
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
            Terms of Service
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
          </div>
        </div>
      </footer>
    </div>
  );
}
