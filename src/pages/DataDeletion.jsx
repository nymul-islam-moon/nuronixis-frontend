import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getDataDeletionStatus } from "../api";
import ThemeToggle from "../components/ThemeToggle";
import {
  APP_NAME, SUPPORT_PAGE_URL, CONTACT_EMAIL, MESSAGE_RETENTION_DAYS, ERASE_COMMAND_EN, ERASE_COMMAND_BN,
} from "../constants/legal";

const EFFECTIVE_DATE = "October 7, 2026";

const code = (text) => (
  <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-sm text-gray-900 dark:bg-gray-800 dark:text-white">{text}</code>
);

const supportLink = (
  <a href={SUPPORT_PAGE_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
    {APP_NAME} Facebook Page
  </a>
);

const SECTIONS = [
  {
    title: "1. Delete your data from Messenger (instant)",
    body: [
      <>If you are a customer who messaged a Facebook Page that uses {APP_NAME}, open the conversation with that Page in Messenger and send exactly: {code(ERASE_COMMAND_EN)} (or in Bangla: {code(ERASE_COMMAND_BN)}).</>,
      "Everything stored about you for that Page is deleted immediately and you receive a confirmation message in the same conversation. If you have messaged more than one Page, send the message to each Page separately.",
    ],
  },
  {
    title: "2. What gets deleted",
    body: [
      "Your orders with that Page (including any stock reserved for an unconfirmed order), your saved name, phone number and delivery address, the record of your conversation, any back-in-stock requests, and any diagnostic conversation log.",
      `Page Owners connect their Page through Facebook Login for Business. Removing ${APP_NAME} in Facebook Settings → Business Integrations automatically disconnects the Page and requests deletion of the stored connection data (the Page access token and the link to your Facebook account). Customers who message a Page are not Facebook Login users; they delete their data with the ${ERASE_COMMAND_EN} command above.`,
    ],
  },
  {
    title: "3. Data that is deleted automatically",
    body: [
      `The text of your messages is kept for at most ${MESSAGE_RETENTION_DAYS} days after your last message so the assistant can follow the conversation, and is then deleted automatically. Order data is deleted on the fixed schedule described in our Privacy Policy.`,
      "You do not need to ask for this to happen.",
    ],
  },
  {
    title: "4. Other ways to ask",
    body: [
      <>If you cannot use Messenger, email {CONTACT_EMAIL} or send a message to the {supportLink} with the name of the Page you ordered from and your order code or phone number. We complete the deletion within 30 days and confirm it to you.</>,
      "You can also ask the Page you ordered from; Page owners can forward deletion requests to us.",
    ],
  },
  {
    title: "5. Page owners",
    body: [
      `A Page owner can ask for their whole ${APP_NAME} account and all associated data (products, orders, business profile, customer data) to be deleted by emailing ${CONTACT_EMAIL}.`,
    ],
  },
];

// Meta sends users here with ?code=<confirmation code> after a deletion request.
function DeletionRequestStatus() {
  const [params] = useSearchParams();
  const code = params.get("code");
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!code) return;
    getDataDeletionStatus(code)
      .then((d) => setState({ status: d.status }))
      .catch((e) => setState({ error: e.message }));
  }, [code]);

  if (!code) return null;
  return (
    <div className="mb-10 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-800/50 dark:bg-blue-950/40 dark:text-blue-300">
      Deletion request <strong className="font-mono">{code}</strong> received.{" "}
      {state === null && "Checking status…"}
      {state?.status && <>Status: <strong>{state.status === "completed" ? "completed" : "in progress"}</strong>.</>}
      {state?.error && <span className="text-red-600 dark:text-red-400">{state.error}</span>}
    </div>
  );
}

export default function DataDeletion() {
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
            Data Deletion
          </h1>
          <p className="mt-4 text-base text-gray-500 dark:text-gray-400">
            How to delete the data {APP_NAME} holds about you · Updated {EFFECTIVE_DATE}
          </p>
        </div>

        <DeletionRequestStatus />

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
