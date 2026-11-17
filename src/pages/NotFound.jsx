import { Link } from "react-router-dom";
import SiteShell, { PageTitle, TextCard } from "../components/SiteShell";

const WAYS = [
  { to: "/", label: "Home" },
  { to: "/#features", label: "Features" },
  { to: "/#how-it-works", label: "How it works" },
  { to: "/#contact", label: "Contact us" },
  { to: "/shop/sign-in", label: "Page owner login" },
  { to: "/privacy-policy", label: "Privacy Policy" },
  { to: "/terms-of-service", label: "Terms of Service" },
  { to: "/data-deletion", label: "Data Deletion" },
];

/** Shown to a logged-out visitor who opens an address that does not exist. */
export default function NotFound() {
  return (
    <SiteShell>
      <PageTitle tag="Error 404" title="Page not found" note="That address does not exist or has moved. Pick where you want to go:" />
      <TextCard>
        <Link to="/" className="nx-btn w-full sm:w-auto">Go to the home page</Link>
        <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {WAYS.map((w) => (
            <li key={w.to}>
              <Link to={w.to} className="flex min-h-[3rem] items-center justify-between rounded-xl border-2 border-[var(--ink)] px-4 text-sm font-extrabold hover:bg-[var(--spark)] hover:text-black">
                {w.label}
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </TextCard>
    </SiteShell>
  );
}
