import { Link } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";
const EFFECTIVE_DATE = "September 23, 2026";

const SECTIONS = [
  {
    title: "1. Introduction",
    body: [
      `Welcome to ${APP_NAME}. These Terms of Service ("Terms") govern your use of our Messenger commerce automation platform, including the page owner dashboard, admin panel, and any bot-driven customer interactions initiated through our system.`,
      "By creating an account, connecting a Facebook Page, or using any part of the service, you agree to be bound by these Terms. If you do not agree, please do not use the service.",
    ],
  },
  {
    title: "2. Definitions",
    body: [
      `"Company", "we", "our", or "us" refers to the operator of ${APP_NAME}. "You" or "Page Owner" refers to the Facebook Page business using the platform. "Service" refers to the ${APP_NAME} platform in full. "Customer" refers to an end user who messages a Page connected to the Service.`,
    ],
  },
  {
    title: "3. Service Description",
    body: [
      `${APP_NAME} is an AI-assisted assistant that helps Facebook Page owners in Bangladesh handle customer conversations and guide them toward order confirmation. The assistant understands and replies in Bangla, English, and Banglish. The platform is not a payment processor, inventory system of record, or long-term order archive. All customer messages remain on Meta's Messenger platform.`,
    ],
  },
  {
    title: "4. Account and Page Owner Responsibilities",
    body: [
      "You are responsible for the accuracy of your business profile, product listings, delivery charges, payment methods, and contact information.",
      "You are responsible for verifying payments received through the transaction identifiers your customers submit. The platform does not process or guarantee any payment.",
      "You are responsible for fulfilling confirmed orders and responding to customer queries, including cancellations, through the contact phone number provided on your business profile.",
      `You are responsible for keeping your account credentials confidential and for all activity that occurs under your account. You connect your Facebook Page through Facebook Login for Business (the ${APP_NAME} administrator can also connect it for you). Disconnecting the Page or removing ${APP_NAME} from your Facebook settings stops the service for that Page.`,
    ],
  },
  {
    title: "5. Data Handling and Retention",
    // Third paragraph (the Privacy Policy cross-reference) is rendered
    // separately by DataHandlingParagraph below, not from this array, so
    // the link is a real <Link>, not a plain string.
    body: [
      "Order records are held for a short operational window only. Order data (including customer name, phone, and delivery address captured on the order form) is automatically deleted a fixed, short period after the customer submits the order form. This reflects that the platform is not an order-storage system.",
      "When a page owner approves a confirmed order, the customer's name, phone number, and address are stored against the page and customer identifier so future orders can be pre-filled. This data can be cleared by the platform administrator at any time.",
    ],
  },
  {
    title: "6. Payments",
    body: [
      "The platform relays payment instructions defined by the page owner (e.g., bKash, Nagad, cash on delivery). Customers submit a transaction identifier in the order form; verification is the page owner's responsibility.",
      "For pages with cash on delivery enabled, the customer pays only the delivery charge in advance. For pages without cash on delivery, the full amount is payable in advance. The same rule applies to pre-orders — there is no additional pre-order-specific advance.",
    ],
  },
  {
    title: "7. Cancellations and Refunds",
    body: [
      "Order cancellations are not handled through the platform interface. Customers or page owners who need to cancel an order should contact the other party by phone using the contact number shown on the order confirmation message.",
      "Refund and return terms are agreed directly between the page owner and their customer, outside the platform. The platform does not store, display, or arbitrate return/refund policies or disputes.",
    ],
  },
  {
    title: "8. Acceptable Use",
    body: [
      "You agree not to use the platform to send spam, deceive customers, misrepresent products, or violate Meta's platform policies. You agree not to attempt to reverse-engineer, disrupt, or gain unauthorized access to the Service. Repeated violations may result in suspension of your page account.",
    ],
  },
  {
    title: "9. Intellectual Property",
    body: [
      `The ${APP_NAME} name, platform, software, and underlying technology are owned by the Company and are not transferred to you by using the Service. Product content, images, and business information you upload remain your property; by uploading it, you grant us a limited license to store and display it as needed to operate the Service on your behalf.`,
    ],
  },
  {
    title: "10. Suspension and Termination",
    body: [
      "We may suspend or terminate access to the Service, with or without notice, for violation of these Terms, non-payment of subscription fees, or extended account inactivity. You may request account closure at any time by contacting the platform administrator.",
      "Sections of these Terms that by their nature should survive termination (including Limitation of Liability, Indemnification, and Governing Law) remain in effect after your account is closed.",
    ],
  },
  {
    title: "11. Limitation of Liability",
    body: [
      `${APP_NAME} is provided on an "as is" and "as available" basis. We are not liable for lost sales, missed messages caused by third-party outages (including Meta), or losses resulting from unverified payments. To the fullest extent permitted by law, our total liability for any claim arising from your use of the Service is limited to the subscription fees you paid in the three months preceding the claim.`,
    ],
  },
  {
    title: "12. Disclaimer of Warranties",
    body: [
      `The Service is provided without warranties of any kind, whether express or implied, including any implied warranty that the Service will be uninterrupted, error-free, or that automated replies will always be accurate. AI-generated responses may occasionally be incomplete or mistaken, and Page Owners remain responsible for reviewing and fulfilling orders accordingly. To the maximum extent permitted by law, ${APP_NAME} makes no representation that the Service will meet your specific requirements.`,
    ],
  },
  {
    title: "13. Third-Party Links and Services",
    body: [
      "The Service integrates with or links to third-party platforms we do not control, including Meta's Messenger Platform and our AI language-processing provider. We are not responsible for the availability, content, or practices of these third parties, and their own terms govern your use of them.",
    ],
  },
  {
    title: "14. Indemnification",
    body: [
      "You agree to indemnify and hold the Company harmless from any claim, loss, or damage arising from your use of the Service, your violation of these Terms, or your violation of any law or third-party right, including claims brought by your own customers relating to orders, products, or payments.",
    ],
  },
  {
    title: "15. Dispute Resolution",
    body: [
      "If a dispute arises between you and the Company, we encourage you to first contact us directly through the support channel listed in your dashboard so we can attempt to resolve it informally. If a dispute cannot be resolved informally, it will be subject to the courts of Bangladesh as described in Section 17.",
    ],
  },
  {
    title: "16. Severability and Entire Agreement",
    body: [
      "If any provision of these Terms is found unenforceable, the remaining provisions continue in full effect. These Terms, together with our Privacy Policy, constitute the entire agreement between you and the Company regarding the Service.",
    ],
  },
  {
    title: "17. Governing Law",
    body: [
      "These Terms are governed by the laws of Bangladesh, without regard to its conflict-of-law provisions.",
    ],
  },
  {
    title: "18. Changes to These Terms",
    body: [
      "We may update these Terms from time to time. Material changes will be communicated through the page owner dashboard, and continued use of the service after such changes constitutes acceptance.",
    ],
  },
  {
    title: "19. Contact",
    body: [
      `For questions about these Terms, contact the ${APP_NAME} team through the support channel listed in your dashboard.`,
    ],
  },
];

function DataHandlingParagraph() {
  return (
    <p className="text-base leading-relaxed text-gray-600 dark:text-gray-300">
      Customer message content is not stored by the platform by default. See our{" "}
      <Link to="/privacy-policy" className="text-brand-500 dark:text-brand-400 hover:underline font-medium">
        Privacy Policy
      </Link>{" "}
      for the full description of what data is collected and how it is used.
    </p>
  );
}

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

        <div className="prose prose-sm dark:prose-invert max-w-none">
          <div className="space-y-10">
            {SECTIONS.map((section) => (
              <section key={section.title} className="scroll-mt-20">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  {section.title}
                </h2>
                <div className="space-y-4">
                  {section.title === "5. Data Handling and Retention" ? (
                    <>
                      <p className="text-base leading-relaxed text-gray-600 dark:text-gray-300">{section.body[0]}</p>
                      <p className="text-base leading-relaxed text-gray-600 dark:text-gray-300">{section.body[1]}</p>
                      <DataHandlingParagraph />
                    </>
                  ) : (
                    section.body.map((paragraph, idx) => (
                      <p key={idx} className="text-base leading-relaxed text-gray-600 dark:text-gray-300">
                        {paragraph}
                      </p>
                    ))
                  )}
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
