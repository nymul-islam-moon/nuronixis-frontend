import { Link } from "react-router-dom";

const APP_NAME = import.meta.env.VITE_APP_NAME || "CueBee";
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
    title: "2. Service Description",
    body: [
      `${APP_NAME} is an AI-assisted assistant that helps Facebook Page owners in Bangladesh handle customer conversations and guide them toward order confirmation. The assistant understands and replies in Bangla, English, and Banglish. The platform is not a payment processor, inventory system of record, or long-term order archive. All customer messages remain on Meta's Messenger platform.`,
    ],
  },
  {
    title: "3. Account and Page Owner Responsibilities",
    body: [
      "You are responsible for the accuracy of your business profile, product listings, delivery charges, payment methods, and contact information.",
      "You are responsible for verifying payments received through the transaction identifiers your customers submit. The platform does not process or guarantee any payment.",
      "You are responsible for fulfilling confirmed orders and responding to customer queries, including cancellations, through the contact phone number provided on your business profile.",
    ],
  },
  {
    title: "4. Data Handling and Retention",
    // Third paragraph (the Privacy Policy cross-reference) is rendered
    // separately by DataHandlingParagraph below, not from this array, so
    // the link is a real <Link>, not a plain string.
    body: [
      "Order records are held for a short operational window only. Order data (including customer name, phone, and delivery address captured on the order form) is automatically deleted a fixed, short period after the customer submits the order form. This reflects that the platform is not an order-storage system.",
      "When a page owner approves a confirmed order, the customer's name, phone number, and address are stored against the page and customer identifier so future orders can be pre-filled. This data can be cleared by the platform administrator at any time.",
    ],
  },
  {
    title: "5. Payments",
    body: [
      "The platform relays payment instructions defined by the page owner (e.g., bKash, Nagad, cash on delivery). Customers submit a transaction identifier in the order form; verification is the page owner's responsibility.",
      "For pages with cash on delivery enabled, the customer pays only the delivery charge in advance. For pages without cash on delivery, the full amount is payable in advance. The same rule applies to pre-orders — there is no additional pre-order-specific advance.",
    ],
  },
  {
    title: "6. Cancellations and Refunds",
    body: [
      "Order cancellations are not handled through the platform interface. Customers or page owners who need to cancel an order should contact the other party by phone using the contact number shown on the order confirmation message.",
      "Refund and return policies are set by each page owner and shown to customers as part of the business profile. The platform does not arbitrate refund disputes.",
    ],
  },
  {
    title: "7. Acceptable Use",
    body: [
      "You agree not to use the platform to send spam, deceive customers, misrepresent products, or violate Meta's platform policies. Repeated violations may result in suspension of your page account.",
    ],
  },
  {
    title: "8. Limitation of Liability",
    body: [
      `${APP_NAME} is provided on an "as is" and "as available" basis. We are not liable for lost sales, missed messages caused by third-party outages (including Meta), or losses resulting from unverified payments.`,
    ],
  },
  {
    title: "9. Changes to These Terms",
    body: [
      "We may update these Terms from time to time. Material changes will be communicated through the page owner dashboard, and continued use of the service after such changes constitutes acceptance.",
    ],
  },
  {
    title: "10. Contact",
    body: [
      `For questions about these Terms, contact the ${APP_NAME} team through the support channel listed in your dashboard.`,
    ],
  },
];

// Section 4's data-handling paragraph links out to the dedicated Privacy
// Policy instead of duplicating its content — this renders that one
// paragraph specially so the link is a real <Link>, not a plain string.
function DataHandlingParagraph() {
  return (
    <p>
      Customer message content is not stored by the platform by default. See our{" "}
      <Link to="/privacy-policy" className="text-brand-500 hover:underline font-medium">
        Privacy Policy
      </Link>{" "}
      for the full description of what data is collected and how it is used.
    </p>
  );
}

export default function TermsCondition() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src="/cuebee-logo.png" className="w-8 h-8 rounded-full object-cover" alt={APP_NAME} />
            <span className="text-base font-semibold text-gray-900 dark:text-white">{APP_NAME}</span>
          </Link>
          <Link
            to="/"
            className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
            Terms of Service
          </h1>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Effective date: {EFFECTIVE_DATE}
          </p>
        </div>

        <div className="space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white/90">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                {section.title === "4. Data Handling and Retention" ? (
                  <>
                    <p>{section.body[0]}</p>
                    <p>{section.body[1]}</p>
                    <DataHandlingParagraph />
                  </>
                ) : (
                  section.body.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
                )}
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-14 pt-6 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-400 dark:text-gray-500">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
