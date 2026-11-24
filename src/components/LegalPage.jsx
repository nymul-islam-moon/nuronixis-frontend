import { useQuery } from "@tanstack/react-query";
import { fetchLegalPage } from "../api";
import { sanitizeLegalHtml } from "../utils/legalHtml";
import SiteShell, { PageTitle, TextCard } from "./SiteShell";
import { useSiteLang } from "../i18n/siteLang";

export const LEGAL_PROSE =
  "prose prose-slate dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4 prose-p:leading-relaxed prose-a:text-brand-600 dark:prose-a:text-brand-400";

/** Public Privacy Policy / Terms page. The text comes from the server: the admin's own
 *  text, or the built-in text that carries the company details. Nothing is hard-coded here. */
export default function LegalPage({ doc, title }) {
  const [lang] = useSiteLang();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["legal_page", doc],
    queryFn: () => fetchLegalPage(doc),
    staleTime: 5 * 60 * 1000,
  });

  return (
    <SiteShell>
      <PageTitle tag="Legal" title={title} note={data?.effective_date ? `Effective from ${data.effective_date}` : undefined} />
      <TextCard>
        {isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-4 animate-pulse rounded bg-[var(--ink)]/10" style={{ width: `${90 - i * 8}%` }} />
            ))}
          </div>
        ) : isError ? (
          <p className="text-base text-[var(--muted)]">This page couldn't be loaded right now. Please try again in a moment.</p>
        ) : !data ? (
          <p className="text-base text-[var(--muted)]">This page hasn't been published yet.</p>
        ) : (
          <article className="nx-prose" lang={lang} dangerouslySetInnerHTML={{ __html: sanitizeLegalHtml(lang === "bn" && data.html_bn ? data.html_bn : data.html) }} />
        )}
      </TextCard>
    </SiteShell>
  );
}
