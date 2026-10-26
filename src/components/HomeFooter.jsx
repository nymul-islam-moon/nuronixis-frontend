import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { useBranding } from "../hooks/useBranding";

const ICONS = {
  address: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  phone: "M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  email: "M4 6h16v12H4V6Zm0 0 8 7 8-7",
  website: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z",
  messenger: "M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3Zm.9 11.2-2.3-2.4-4.4 2.4 4.9-5.1 2.3 2.4 4.3-2.4-4.8 5.1Z",
};

function Icon({ name, className = "h-4 w-4" }) {
  const filled = name === "messenger";
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 24 24" aria-hidden="true"
      fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"}
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

function Column({ title, children }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--spark)]">{title}</h3>
      <ul className="mt-4 space-y-3 text-sm">{children}</ul>
    </div>
  );
}

const linkCls = "opacity-75 transition-colors hover:text-[var(--spark)] hover:opacity-100";

// Home page footer: brand, product anchors, legal pages and the company's contact
// details (Admin → Settings → Company details; empty fields are hidden).
export default function HomeFooter({ navLinks }) {
  const { company } = useBranding();
  const contacts = [
    company.address && { key: "address", label: company.address },
    company.phone && { key: "phone", label: company.phone, href: `tel:${company.phone.replace(/[^0-9+]/g, "")}` },
    company.email && { key: "email", label: company.email, href: `mailto:${company.email}` },
    company.website && { key: "website", label: company.website.replace(/^https?:\/\//, ""), href: company.website, external: true },
  ].filter(Boolean);

  return (
    <footer className="relative overflow-hidden border-t-2 border-[var(--ink)] bg-[var(--block)] text-[var(--block-fg)]" data-testid="home-footer">
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-12">
          <div className="col-span-2 lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <BrandLogo className="h-10 w-14 text-[#8fa0ff]" />
              <span className="text-xl font-black tracking-tight">{company.product_name}</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed opacity-70">
              The AI sales assistant for Facebook Pages. Your customers message, {company.product_name} answers, finds products and collects orders for you.
            </p>
            <a href={company.support_url} target="_blank" rel="noopener noreferrer" className="nx-btn mt-6 !py-2.5 !border-[var(--block-fg)] !shadow-[3px_3px_0_var(--block-fg)]">
              <Icon name="messenger" />
              Message us on Messenger
            </a>
          </div>

          <div className="lg:col-span-2">
            <Column title="Product">
              {navLinks.filter((l) => l.href !== "#contact").map((l) => (
                <li key={l.href}><a href={l.href} className={linkCls}>{l.label}</a></li>
              ))}
            </Column>
          </div>

          <div className="lg:col-span-2">
            <Column title="Legal">
              <li><Link to="/privacy-policy" className={linkCls}>Privacy Policy</Link></li>
              <li><Link to="/terms-of-service" className={linkCls}>Terms of Service</Link></li>
              <li><Link to="/data-deletion" className={linkCls}>Data Deletion</Link></li>
            </Column>
          </div>

          <div className="col-span-2 lg:col-span-4">
            <Column title="Contact">
              {contacts.map((c) => (
                <li key={c.key} className="flex items-start gap-3" data-testid={`footer-${c.key}`}>
                  <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--spark)] text-black">
                    <Icon name={c.key} />
                  </span>
                  {c.href ? (
                    <a href={c.href} className={`${linkCls} break-all pt-1`} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c.label}</a>
                  ) : (
                    <span className="pt-1 opacity-70">{c.label}</span>
                  )}
                </li>
              ))}
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--spark)] text-black">
                  <Icon name="messenger" />
                </span>
                <a href={company.support_url} target="_blank" rel="noopener noreferrer" className={`${linkCls} pt-1`}>
                  {company.product_name} on Facebook
                </a>
              </li>
            </Column>
          </div>
        </div>

        <p aria-hidden="true" className="mt-14 select-none text-center text-[17vw] font-black leading-none tracking-tighter text-transparent [-webkit-text-stroke:2px_var(--block-fg)] opacity-25 sm:text-[11rem]">
          {company.product_name}
        </p>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t-2 border-[var(--block-fg)]/20 pt-6 text-xs opacity-80 sm:flex-row">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {company.product_name}. All rights reserved.
            <span className="mx-2 hidden sm:inline" aria-hidden="true">·</span>
            <span className="block sm:inline" data-testid="footer-company">
              {company.name.trim().toLowerCase() === company.product_name.trim().toLowerCase()
                ? <>{company.owner ? `Proprietor: ${company.owner} · ` : ""}Dhaka, Bangladesh</>
                : <>A product of <strong className="font-bold">{company.name}</strong></>}
            </span>
          </p>
          <a href="#top" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition-colors hover:bg-[var(--spark)] hover:text-black">
            Back to top
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
