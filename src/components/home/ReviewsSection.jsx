import { pageAvatarSrc } from "../PageAvatar";
import { fill, num } from "../../i18n/homeText";

// Shop owners' reviews (published from Admin → Settings → Home page → Reviews). The server sends them only while
// the section is switched on and at least three are published; otherwise this renders nothing. Each review is
// shown as its owner wrote it, with their photo or their Page picture.
function Avatar({ name, url }) {
  const src = pageAvatarSrc(url);
  if (src) return <img src={src} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full border-2 border-[var(--ink)] object-cover" />;
  return (
    <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[var(--ink)] bg-[var(--spark)] text-lg font-black text-black">
      {(name || "N").trim().charAt(0).toUpperCase()}
    </span>
  );
}

export default function ReviewsSection({ reviews, lang, t }) {
  if (!reviews?.length) return null;
  return (
    <section id="reviews" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <p className="nx-tag">{t.reviews.tag}</p>
      <h2 className="mt-3 text-3xl font-black leading-[1.1] tracking-tight text-balance sm:text-5xl">
        {t.reviews.title1}<span className="nx-mark">{t.reviews.titleMark}</span>
      </h2>
      <p className="mt-4 text-base text-[var(--muted)]">{t.reviews.body}</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r) => (
          <figure key={r.id} className="nx-card flex flex-col p-6" data-testid="home-review">
            <p className="text-xl tracking-wider text-[var(--ink)]" aria-label={fill(t.reviews.stars, { n: num(r.stars, lang) })}>
              {"★".repeat(r.stars)}<span className="opacity-25">{"★".repeat(5 - r.stars)}</span>
            </p>
            <blockquote className="mt-4 flex-1 text-base font-semibold leading-relaxed">“{r.text}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              <Avatar name={r.shop_name} url={r.photo_url} />
              <span className="font-black">{r.shop_name}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
