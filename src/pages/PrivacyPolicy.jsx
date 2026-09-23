import { Link } from "react-router-dom";

const APP_NAME = import.meta.env.VITE_APP_NAME || "CueBee";
const EFFECTIVE_DATE = "September 23, 2026";

const SECTIONS = [
  {
    title: "1. Who This Policy Covers",
    body: [
      `This Privacy Policy explains how ${APP_NAME} ("we", "our", "the platform") collects, uses, stores, and deletes data when it operates a Messenger automation service on behalf of a Facebook Page. It applies to every Page connected to the platform and every customer who messages one of those Pages.`,
      `${APP_NAME} is built for Facebook Page businesses operating in Bangladesh. The assistant understands and replies to customer messages in Bangla, English, and Banglish (romanized Bangla), and payment instructions reflect common local methods (bKash, Nagad, cash on delivery).`,
      `${APP_NAME} does not use Facebook Login or any OAuth consent flow. A page owner (or the platform administrator, on the owner's behalf) connects a Page manually, by providing a Page access token generated through the owner's own Meta developer account. This document describes what happens to data once that connection is active.`,
    ],
  },
  {
    title: "2. Data We Collect From Customer Messages",
    body: [
      `When a customer messages a connected Page, Meta delivers that message to our system through the Messenger Platform webhook so we can generate a reply. By default, the content of that message is not stored anywhere in our database or logs once the reply has been generated and sent.`,
      "The one exception: a page owner's administrator may turn on conversation logging for a specific Page — typically to diagnose a reported issue with the bot's replies. When this is active, that Page's owner sees a clear, persistent notice in their own dashboard stating that logging is on, for as long as it remains on. Logging is off by default for every Page and is never enabled silently.",
      "We do not use customer message content for advertising, and we do not sell customer data to any third party.",
    ],
  },
  {
    title: "3. Data We Collect For Orders",
    body: [
      "When a customer completes an order through the bot (name, phone number, delivery address, and a payment reference they provide), that information is stored only long enough for the page owner to review and confirm the order. It is automatically and permanently deleted a fixed, short period after submission — this reflects that the platform is an order-relay tool, not a long-term customer records system.",
      "If an order is confirmed, a minimal record (customer name, phone, and address) may be retained against the Page so a returning customer's next order can be pre-filled without asking them to retype it. A page owner's administrator can clear this stored information at any time.",
    ],
  },
  {
    title: "4. Data We Collect For Product Catalogs",
    body: [
      `Page owners upload their own product information (name, description, price, images, and links) directly into the platform to build their catalog. This is business data the owner controls, not personal data about the owner's customers. Every uploaded product is visible to the owner in their dashboard, and the owner can delete any product at any time using the delete control on that product.`,
    ],
  },
  {
    title: "5. How We Use Third-Party AI Services",
    body: [
      "To understand a customer's message and find the right product, the platform sends the relevant text to an AI language-processing provider (OpenAI). Only what's needed to answer that specific message is sent — never a customer's full message history, and never data unrelated to that request. The provider processes this data under its own data-use terms and does not use it to train models on our customers' behalf.",
    ],
  },
  {
    title: "6. What We Never Collect",
    body: [
      "We do not access, request, or store a customer's Facebook profile, friends list, posts, or any Facebook data beyond the content of a message they send directly to a connected Page. We do not track customers across other apps or websites.",
    ],
  },
  {
    title: "7. Data Deletion",
    body: [
      "Order data is deleted automatically on a fixed schedule (see Section 3) — no request is needed for this to happen.",
      `To request deletion of any other data we may hold about you (for example, a saved delivery address on file after a confirmed order), contact the page owner you ordered from, or reach the ${APP_NAME} team through the support channel listed in the platform's dashboard. We will confirm the deletion once it's complete.`,
      "A page owner may request deletion of their entire account and all associated data (products, orders on file, business profile) at any time by contacting the platform administrator.",
    ],
  },
  {
    title: "8. Data Security",
    body: [
      "Access tokens, credentials, and stored data are kept in access-controlled systems. Only the platform administrator and the relevant page owner can view a Page's own data — page owners cannot see another Page's customers, orders, or products.",
    ],
  },
  {
    title: "9. Changes to This Policy",
    body: [
      "We may update this Privacy Policy as the platform's features change. Material changes will be reflected here with an updated effective date, and where appropriate, communicated through the page owner dashboard.",
    ],
  },
  {
    title: "10. Contact",
    body: [
      `For questions about this Privacy Policy or to make a data request, contact the ${APP_NAME} team through the support channel listed in your dashboard.`,
    ],
  },
];

export default function PrivacyPolicy() {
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
            Privacy Policy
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
                {section.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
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
