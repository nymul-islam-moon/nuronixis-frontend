import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getDataDeletionStatus } from "../api";
import SiteShell, { PageTitle, TextCard } from "../components/SiteShell";
import { APP_NAME, MESSAGE_MEMORY_HOURS } from "../constants/legal";
import { useBranding } from "../hooks/useBranding";

const EFFECTIVE_DATE = "October 27, 2026";

// Written for Page owners: they are the only people who use and sign in to the app.
// Deletion works per Page. The email is the company's (Admin → Settings → Company
// details); until one is filled in, requests go through the Facebook Page.
function buildSections(company) {
  const link = "";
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
        <>Sign in to {APP_NAME}, open <strong>Privacy &amp; data</strong> and choose <strong>Request account deletion</strong>. We review requests, usually within 2 business days and always within 30 days. Once approved, the same screen shows <strong>Delete my account and all data</strong>: enter your password and type your Page name to confirm. The approval is valid for 7 days, the deletion then happens immediately and cannot be undone.</>,
        <>If you cannot sign in, {contact} with the name of your Page instead. We delete it within 30 days and confirm it to you.</>,
        "This deletes everything we hold for the Page: the Page connection, your products, your business profile and settings, subscription records, orders, and the conversation and checkout records stored for the Page. Order records already saved to your own Google Sheet stay in your Google account. A paid period that is still running is lost and not refunded.",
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
        `Even without a request, the last few messages of a conversation are kept in memory only (never in a database or on disk) for at most ${MESSAGE_MEMORY_HOURS} hours after the last message so the assistant can follow the conversation, and orders leave the system at the daily order export: they are saved to the Page owner's own Google Sheet when one is connected, otherwise deleted after a few days. This is described in our Privacy Policy.`,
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
    <div className="mb-8 rounded-2xl border-2 border-[var(--ink)] bg-[var(--spark)] p-4 text-sm font-semibold text-black shadow-[4px_4px_0_var(--ink)]">
      Deletion request <strong className="font-mono">{code}</strong> received.{" "}
      {state === null && "Checking status…"}
      {state?.status && <>Status: <strong>{state.status === "completed" ? "completed" : "in progress"}</strong>.</>}
      {state?.error && <span className="font-bold">{state.error}</span>}
    </div>
  );
}

export default function DataDeletion() {
  const { company } = useBranding();
  const SECTIONS = buildSections(company);
  return (
    <SiteShell>
      <PageTitle
        tag="Legal"
        title="Data Deletion"
        note={`For Page owners: how to remove ${APP_NAME} and delete your Page’s data · Updated ${EFFECTIVE_DATE}`}
      />
      <DeletionRequestStatus />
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
