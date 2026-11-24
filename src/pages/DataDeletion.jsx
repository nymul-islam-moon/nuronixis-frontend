import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getDataDeletionStatus } from "../api";
import SiteShell, { PageTitle, TextCard } from "../components/SiteShell";
import { APP_NAME } from "../constants/legal";
import { useBranding } from "../hooks/useBranding";
import { useSiteLang } from "../i18n/siteLang";

const EFFECTIVE_DATE = "November 24, 2026";

// Simple, plain wording in English and Bangla. Says what the owner does and what happens, nothing about how the system works.
function buildSections(company, lang) {
  const email = company.email;
  const contact = (en) => (email
    ? <>{en ? "email" : "ইমেইল"} <a href={`mailto:${email}`} className="underline">{email}</a></>
    : <>{en ? "send a message to our" : "আমাদের"} <a href={company.support_url} target="_blank" rel="noopener noreferrer" className="underline">{APP_NAME} {en ? "Facebook Page" : "ফেসবুক পেজে বার্তা দিন"}</a></>);
  if (lang === "bn") {
    return [
      { title: "১. এই পাতা কাদের জন্য", body: [
        `এই পাতায় বলা হয়েছে কীভাবে একজন পেজ মালিক ${APP_NAME}-এ তার পেজ মুছে ফেলতে পারেন। শুধু পেজ মালিকরা ${APP_NAME}-এ লগইন করেন।`,
        "যারা কোনো পেজে বার্তা পাঠিয়েছেন, তারা সেই পেজের সঙ্গে যোগাযোগ করুন।",
      ]},
      { title: "২. পেজ মুছে ফেলার অনুরোধ", body: [
        <>{APP_NAME}-এ লগইন করুন, <strong>Privacy &amp; data</strong> খুলুন, আপনার পাসওয়ার্ড দিন এবং পেজের নাম হুবহু লিখুন, তারপর <strong>Delete my Page</strong> চাপুন।</>,
        "আপনার পেজ ও এর সব তথ্য ২৪ ঘণ্টার মধ্যে মুছে ফেলা হবে। এর মধ্যে পণ্য, কাস্টমার, অর্ডার, বার্তা ও পেমেন্টের রেকর্ড থাকবে। ২৪ ঘণ্টার আগে আপনি একই পাতা থেকে অনুরোধ বাতিল করতে পারবেন।",
        "মুছে ফেলার পর আমরা ওই পেজের কোনো রেকর্ড রাখি না।",
      ]},
      { title: "৩. লগইন করতে না পারলে", body: [
        <>{contact(false)} মাধ্যমে আপনার পেজের নাম জানান। আমরা ২৪ ঘণ্টার মধ্যে পেজটি মুছে ফেলব এবং আপনাকে জানাব।</>,
      ]},
      { title: "৪. ফেসবুক থেকে সংযোগ বিচ্ছিন্ন করুন", body: [
        <>ফেসবুকে <strong>Settings &amp; privacy → Settings → Business Integrations</strong> খুলুন, {APP_NAME} খুঁজে বের করে Remove চাপুন। এতে আপনার পেজের ফেসবুক সংযোগ তৎক্ষণাৎ বন্ধ হবে।</>,
      ]},
      { title: "৫. মেসেঞ্জার বার্তা", body: [
        `আপনার পেজের মেসেঞ্জার বার্তা ফেসবুকের ইনবক্সে থাকে। ${APP_NAME} সেই ইনবক্স নিয়ন্ত্রণ করে না এবং সেখান থেকে বার্তা মুছতে পারে না। মেটা বিজনেস স্যুটের মতো ফেসবুকের নিজস্ব টুল ব্যবহার করুন।`,
      ]},
    ];
  }
  return [
    { title: "1. Who this page is for", body: [
      `This page explains how a Page owner can delete its Page from ${APP_NAME}. Only Page owners sign in to ${APP_NAME}.`,
      "If you sent a message to a Page, please contact that Page.",
    ]},
    { title: "2. Ask to delete your Page", body: [
      <>Sign in to {APP_NAME}, open <strong>Privacy &amp; data</strong>, enter your password, type your Page name exactly, then press <strong>Delete my Page</strong>.</>,
      "Your Page and all of its data are removed within 24 hours. This includes products, customers, orders, messages and payment records. You can cancel the request from the same page until then.",
      "After the Page is removed, we keep no record of it.",
    ]},
    { title: "3. If you cannot sign in", body: [
      <>{contact(true)} with the name of your Page. We will remove the Page within 24 hours and let you know.</>,
    ]},
    { title: "4. Disconnect from Facebook", body: [
      <>In Facebook, go to <strong>Settings &amp; privacy → Settings → Business Integrations</strong>, find {APP_NAME} and select <strong>Remove</strong>. This disconnects your Page from {APP_NAME} at once.</>,
    ]},
    { title: "5. Messenger messages", body: [
      `Messages sent to your Page stay in Facebook Messenger. ${APP_NAME} does not control that inbox and cannot delete messages from it. Use Facebook's own tools, such as Meta Business Suite.`,
    ]},
  ];
}

// Meta sends users here with ?code=<confirmation code> after a deletion request.
function DeletionRequestStatus({ lang }) {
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
  const en = lang !== "bn";
  return (
    <div className="mb-8 rounded-2xl border-2 border-[var(--ink)] bg-[var(--spark)] p-4 text-sm font-semibold text-black shadow-[4px_4px_0_var(--ink)]">
      {en ? "Deletion request" : "মুছে ফেলার অনুরোধ"} <strong className="font-mono">{code}</strong> {en ? "received." : "পাওয়া গেছে।"}{" "}
      {state === null && (en ? "Checking status…" : "অবস্থা দেখা হচ্ছে…")}
      {state?.status && <>{en ? "Status: " : "অবস্থা: "}<strong>{state.status === "completed" ? (en ? "completed" : "সম্পন্ন") : (en ? "in progress" : "চলছে")}</strong>.</>}
      {state?.error && <span className="font-bold">{state.error}</span>}
    </div>
  );
}

export default function DataDeletion() {
  const { company } = useBranding();
  const [lang] = useSiteLang();
  const SECTIONS = buildSections(company, lang);
  const bn = lang === "bn";
  return (
    <SiteShell>
      <PageTitle
        tag={bn ? "আইনি" : "Legal"}
        title={bn ? "তথ্য মুছে ফেলা" : "Data Deletion"}
        note={bn ? `পেজ মালিকদের জন্য · হালনাগাদ ${EFFECTIVE_DATE}` : `For Page owners · Updated ${EFFECTIVE_DATE}`}
      />
      <DeletionRequestStatus lang={lang} />
      <TextCard>
        <div className="nx-prose" lang={lang}>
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
