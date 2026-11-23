import { Link } from "react-router-dom";

// The welcome offer line (Admin → Settings → Home page → Offer) as a strip above the home page header.
// Only words, never an amount; hidden when switched off.
export default function OfferBanner({ offer, lang, cta }) {
  if (!offer) return null;
  return (
    <div className="border-b-2 border-[var(--ink)] bg-[var(--spark)] text-black" data-testid="home-offer">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-sm font-black sm:px-6 lg:px-8">
        <span aria-hidden="true">🎁</span>
        <span>{lang === "bn" ? offer.text_bn : offer.text_en}</span>
        <Link to="/shop/sign-in" className="underline decoration-2 underline-offset-4 hover:no-underline">{cta} →</Link>
      </div>
    </div>
  );
}
