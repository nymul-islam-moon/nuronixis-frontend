import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getDataDeletionStatus } from "../api";
import ThemeToggle from "../components/ThemeToggle";
import { APP_NAME, MESSAGE_RETENTION_DAYS } from "../constants/legal";
import BrandLogo from "../components/BrandLogo";
import CompanyBlock from "../components/CompanyBlock";
import { useBranding } from "../hooks/useBranding";

const EFFECTIVE_DATE = "October 23, 2026";

// Written for Page owners: they are the only people who use and sign in to the app.
// Deletion works per Page. The email is the company's (Admin → Settings → Company
// details); until one is filled in, requests go through the Facebook Page.
function buildSections(company) {
  const link = "font-medium text-brand-600 hover:underline dark:text-brand-400";
  const contact = company.email
    ? <>email <a href={`mailto:${company.email}`} className={link}>{company.email}</a></>
    : <>send a message to the <a href={company.support_url} target="_blank" rel="noopener noreferrer" className={link}>{APP_NAME} Facebook Page</a></>;
  return [
    {
      title: "1. Who this page is for",
      body: [
        `${APP_NAME} is used by businesses that connect their Facebook Page to it with Facebook Login for Business (Page owners). This page explains how a Page owner can remove ${APP_NAME} and delete their Page's data.`,
        `People who send messages to a Page do not use or sign in to ${APP_NAME}. If you messaged a Page, please contact that Page.`,
      ],
    },
    {
      title: `2. Remove ${APP_NAME} from Facebook`,
      body: [
        <>In Facebook, go to Settings &amp; privacy → Settings → Business Integrations, find {APP_NAME} and select Remove. We disconnect your Page at once and delete the Facebook connection data we hold: the Page access token, the link to your Facebook account and your Facebook business details.</>,
        "If you send a deletion request through Facebook, you receive a confirmation code. Open this page with that code to see the status of your request.",
      ],
    },
    {
      title: "3. Delete your Page's data",
      body: [
        <>To delete your Page and all of its data from {APP_NAME}, {contact} with the name of your Page. We delete it within 30 days and confirm it to you.</>,
        "This deletes everything we hold for the Page: the Page connection, your products, your business profile and settings, orders, and the conversation and checkout records stored for the Page.",
      ],
    },
    {
      title: "4. Messenger conversations",
      body: [
        `Messages sent to your Page stay in your Page's Messenger inbox. ${APP_NAME} does not own or control that inbox and cannot delete messages from it. You manage them with Meta's own tools, such as Meta Business Suite.`,
      ],
    },
    {
      title: "5. Data deleted automatically",
      body: [
        `Even without a request, the text of messages is kept for at most ${MESSAGE_RETENTION_DAYS} days after the last message so the assistant can follow the conversation, and order records are deleted 24 hours after the order is placed. This is described in our Privacy Policy.`,
      ],
    },
  ];
}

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
  const { company } = useBranding();
  const SECTIONS = buildSections(company);
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo className="w-10 h-10 rounded-full shadow-sm" />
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
            For Page owners: how to remove {APP_NAME} and delete your Page’s data · Updated {EFFECTIVE_DATE}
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
            <BrandLogo className="w-8 h-8 rounded-full shadow-sm" />
            <span className="text-sm text-gray-500 dark:text-gray-400">
              © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </span>
          </div>
          <CompanyBlock className="text-xs" align="end" />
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
