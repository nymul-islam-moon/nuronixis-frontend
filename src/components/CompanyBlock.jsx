import { useBranding } from "../hooks/useBranding";

/** "Nuronixis is a product of MAAZ NEURAL" and whichever contact details are filled in
 *  (Admin → Settings → Company details). Empty fields are not shown. */
const ALIGN = {
  center: { text: "text-center", row: "justify-center" },
  end: { text: "text-center sm:text-right", row: "justify-center sm:justify-end" },
};

export default function CompanyBlock({ className = "", align = "center" }) {
  const a = ALIGN[align];
  const { company } = useBranding();
  const link = "hover:underline text-brand-600 dark:text-brand-400";
  return (
    <div className={`text-sm text-gray-500 dark:text-gray-400 ${a.text} ${className}`} data-testid="company-block">
      <p>
        {company.product_name} is a product of <strong className="font-semibold text-gray-700 dark:text-gray-200">{company.name}</strong>.
      </p>
      {company.address && <p data-testid="company-address">{company.address}</p>}
      <p className={`flex flex-wrap gap-x-4 ${a.row}`}>
        {company.phone && <a data-testid="company-phone" href={`tel:${company.phone.replace(/[^0-9+]/g, "")}`} className={link}>{company.phone}</a>}
        {company.email && <a data-testid="company-email" href={`mailto:${company.email}`} className={link}>{company.email}</a>}
        {company.website && <a data-testid="company-website" href={company.website} target="_blank" rel="noopener noreferrer" className={link}>{company.website.replace(/^https?:\/\//, "")}</a>}
      </p>
    </div>
  );
}
