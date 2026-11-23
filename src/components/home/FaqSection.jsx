// The home page FAQ (managed in Admin → Settings → Home page), shown in the page's language. Hidden when empty.
export default function FaqSection({ faqs, lang, t }) {
  if (!faqs?.length) return null;
  return (
    <section id="faq" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <p className="nx-tag">{t.faq.tag}</p>
      <h2 className="mt-3 text-3xl font-black leading-[1.1] tracking-tight text-balance sm:text-5xl">
        {t.faq.title1}<span className="nx-mark">{t.faq.titleMark}</span>
      </h2>
      <div className="mt-10 space-y-4">
        {faqs.map((f) => (
          <details key={f.id} className="nx-card group p-0 hover:!transform-none" data-testid="home-faq">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-black sm:p-6 sm:text-lg [&::-webkit-details-marker]:hidden">
              {lang === "bn" ? f.question_bn : f.question_en}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--ink)] bg-[var(--spark)] text-lg font-black text-black transition-transform group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="px-5 pb-6 text-sm leading-relaxed text-[var(--muted)] sm:px-6 sm:text-base">{lang === "bn" ? f.answer_bn : f.answer_en}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
