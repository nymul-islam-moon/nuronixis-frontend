import { useState } from "react";
import { NavLink } from "react-router-dom";
import { clearAuthState } from "../utils/clearCache";

/* ── Popular, recognizable icons for better UX ── */
const HOME_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path fillRule="evenodd" clipRule="evenodd" d="M2 12L12 3L22 12V20C22 20.5304 21.7893 21.0391 21.4142 21.4142C21.0391 21.7893 20.5304 22 20 22H4C3.46957 22 2.96086 21.7893 2.58579 21.4142C2.21071 21.0391 2 20.5304 2 20V12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M9 22V12H15V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const DOCUMENT_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M14 2V8H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const CHECK_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const BOX_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M21 16.5V8.25C21.0003 7.85257 20.8656 7.46694 20.6146 7.15505L12.3646 1.1363C12.154 0.981 11.8972 0.981 11.6866 1.1363L3.4366 7.15505C3.18563 7.46694 3.05066 7.85257 3.051 8.25V16.5C3.051 17.2956 3.36614 18.0587 3.93104 18.6237C4.49595 19.1886 5.25916 19.5037 6.055 19.5037H17.945C18.7408 19.5037 19.504 19.1886 20.0689 18.6237C20.6339 18.0587 20.949 17.2956 20.949 16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M3.5 8.5L12 14.25L20.5 8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M12 21V14.25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const SHOPPING_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M9 2C8.44772 2 8 2.44772 8 3C8 3.55228 8.44772 4 9 4H10.0899C10.3877 4 10.6654 4.1527 10.8299 4.404L11 4.65V4.65L12.5399 7H19C20.6569 7 22 8.34315 22 10V18C22 19.6569 20.6569 21 19 21H5C3.34315 21 2 19.6569 2 18V9C2 8.44772 2.44772 8 3 8H8.16978C8.399 8 8.61595 7.89325 8.75 7.70711L10.0899 5.607" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <circle cx="9" cy="17" r="1" fill="currentColor"/>
    <circle cx="17" cy="17" r="1" fill="currentColor"/>
  </svg>
);

const BUILDING_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M3 21H21V3H13V9H11V3H3V21Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M9 9H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M9 13H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M9 17H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const DATABASE_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <ellipse cx="12" cy="5" rx="9" ry="3" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M3 5V19C3 20.66 7.03 22 12 22C16.97 22 21 20.66 21 19V5" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M3 12C3 13.66 7.03 15 12 15C16.97 15 21 13.66 21 12" stroke="currentColor" strokeWidth="2" fill="none"/>
  </svg>
);

const ENVELOPE_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const WORKFLOW_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <circle cx="6" cy="6" r="2" stroke="currentColor" strokeWidth="2" fill="none"/>
    <circle cx="18" cy="6" r="2" stroke="currentColor" strokeWidth="2" fill="none"/>
    <circle cx="12" cy="18" r="2" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M8 6H16" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M16 8V14M8 8V14" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M12 16V14" stroke="currentColor" strokeWidth="2" fill="none"/>
  </svg>
);

const USERS_ICON = (active) => (
  <svg className={active ? "fill-brand-500 dark:fill-brand-400" : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M17 21H19C20.1046 21 21 20.1046 21 19V19C21 17.3431 19.6569 16 18 16H6C4.34315 16 3 17.3431 3 19V19C3 20.1046 3.89543 21 5 21H7M12 13C14.2091 13 16 11.2091 16 9C16 6.79086 14.2091 5 12 5C9.79086 5 8 6.79086 8 9C8 11.2091 9.79086 13 12 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const MENU_ITEMS = [
  {
    key: "Dashboard",
    to: "/admin/dashboard",
    icon: HOME_ICON,
  },
];

/* ── Settings icon ── */
function SettingsIcon({ active }) {
  return (
    <svg
      className={active
        ? "fill-brand-500 dark:fill-brand-400"
        : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
      width="24" height="24" viewBox="0 0 24 24" fill="none"
    >
      <path fillRule="evenodd" clipRule="evenodd"
        d="M10.4858 3.5L13.5182 3.5C13.9233 3.5 14.2518 3.82851 14.2518 4.23377C14.2518 5.9529 16.1129 7.02795 17.602 6.1682C17.9528 5.96567 18.4014 6.08586 18.6039 6.43667L20.1203 9.0631C20.3229 9.41407 20.2027 9.86286 19.8517 10.0655C18.3625 10.9253 18.3625 13.0747 19.8517 13.9345C20.2026 14.1372 20.3229 14.5859 20.1203 14.9369L18.6039 17.5634C18.4013 17.9142 17.9528 18.0344 17.602 17.8318C16.1129 16.9721 14.2518 18.0471 14.2518 19.7663C14.2518 20.1715 13.9233 20.5 13.5182 20.5H10.4858C10.0804 20.5 9.75182 20.1714 9.75182 19.766C9.75182 18.0461 7.88983 16.9717 6.40067 17.8314C6.04945 18.0342 5.60037 17.9139 5.39767 17.5628L3.88167 14.937C3.67903 14.586 3.79928 14.1372 4.15026 13.9346C5.63949 13.0748 5.63946 10.9253 4.15025 10.0655C3.79926 9.86282 3.67901 9.41401 3.88165 9.06303L5.39764 6.43725C5.60034 6.08617 6.04943 5.96581 6.40065 6.16858C7.88982 7.02836 9.75182 5.9539 9.75182 4.23399C9.75182 3.82862 10.0804 3.5 10.4858 3.5ZM9.6659 11.9999C9.6659 10.7103 10.7113 9.66493 12.0009 9.66493C13.2905 9.66493 14.3359 10.7103 14.3359 11.9999C14.3359 13.2895 13.2905 14.3349 12.0009 14.3349C10.7113 14.3349 9.6659 13.2895 9.6659 11.9999Z"
      />
    </svg>
  );
}

/* ── Three-dots icon for collapsed group headers ── */
function DotsIcon({ collapsed }) {
  if (!collapsed) return null;
  return (
    <svg className="menu-group-icon hidden lg:block mx-auto fill-gray-400" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path fillRule="evenodd" clipRule="evenodd"
        d="M5.99915 10.2451C6.96564 10.2451 7.74915 11.0286 7.74915 11.9951V12.0051C7.74915 12.9716 6.96564 13.7551 5.99915 13.7551C5.03265 13.7551 4.24915 12.9716 4.24915 12.0051V11.9951C4.24915 11.0286 5.03265 10.2451 5.99915 10.2451ZM17.9991 10.2451C18.9656 10.2451 19.7491 11.0286 19.7491 11.9951V12.0051C19.7491 12.9716 18.9656 13.7551 17.9991 13.7551C17.0326 13.7551 16.2491 12.9716 16.2491 12.0051V11.9951C16.2491 11.0286 17.0326 10.2451 17.9991 10.2451ZM13.7491 11.9951C13.7491 11.0286 12.9656 10.2451 11.9991 10.2451C11.0326 10.2451 10.2491 11.0286 10.2491 11.9951V12.0051C10.2491 12.9716 11.0326 13.7551 11.9991 13.7551C12.9656 13.7551 13.7491 12.9716 13.7491 12.0051V11.9951Z"
      />
    </svg>
  );
}

export default function Sidebar({ sidebarToggle, setSidebarToggle }) {
  const [openSection, setOpenSection] = useState(null);

  /* true = 90px icon-only on desktop, visible on mobile */
  const collapsed = sidebarToggle;

  /* Detect user type from localStorage to show role-specific menu items */
  const isPageOwner = !!localStorage.getItem("page_token");
  const isAdmin = !!localStorage.getItem("admin_token");

  return (
    <>
      {/* Mobile overlay */}
      {sidebarToggle && (
        <div
          className="fixed inset-0 z-[9998] bg-black/40 lg:hidden"
          onClick={() => setSidebarToggle(false)}
        />
      )}

      <aside
        className={[
          "sidebar fixed left-0 top-0 z-[9998] flex h-screen w-[290px] flex-col overflow-y-hidden",
          "border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
          "transition-all duration-300 ease-in-out",
          "lg:static lg:translate-x-0",
          collapsed ? "translate-x-0 lg:w-[90px]" : "-translate-x-full",
        ].join(" ")}
      >
        {/* ── Logo ── */}
        <div
          className={[
            "sidebar-header flex items-center gap-2 pt-8 pb-7 px-5 border-b border-gray-200 dark:border-gray-800",
            collapsed ? "lg:justify-center" : "justify-between",
          ].join(" ")}
        >
          {/* Full logo */}
          <a href="/" className={`logo flex items-center gap-2 ${collapsed ? "lg:hidden" : ""}`}>
            <img src="/cuebee-logo.png" className="flex-shrink-0 w-9 h-9 rounded-full object-cover" alt="CueBee" />
            <span className="text-xl font-bold text-gray-900 dark:text-white">CueBee</span>
          </a>

          {/* Icon-only logo (collapsed desktop) */}
          <a href="/" className={`logo-icon ${collapsed ? "lg:flex" : "hidden"} hidden items-center justify-center`}>
            <img src="/cuebee-logo.png" className="w-9 h-9 rounded-full object-cover" alt="CueBee" />
          </a>
        </div>

        {/* ── Nav ── */}
        <div className="flex flex-col overflow-y-auto no-scrollbar duration-300 ease-linear">
          <nav className="px-4 py-4">

            {/* Dashboard */}
            <ul className="flex flex-col gap-1 mb-6">
              {MENU_ITEMS.map((item) => {
                const itemRoute = item.key === "Dashboard" && isPageOwner ? "/page/dashboard" : item.to;
                return (
                  <li key={item.key}>
                    <NavLink
                      to={itemRoute}
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {item.icon(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            {item.key}
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>

            {/* Page Owners: Products & Business */}
            {isPageOwner && (
              <>
                <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                  <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Manage</span>
                  <DotsIcon collapsed={collapsed} />
                </h3>
                <ul className="flex flex-col gap-1 mb-6">
                  <li>
                    <NavLink
                      to="/page/products"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {SHOPPING_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Products
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/business-info/edit"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {BUILDING_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Business Info
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/topup"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {BOX_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Request Top-up
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/pending-orders"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {SHOPPING_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Pending Orders
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </>
            )}

            {/* Admin: Content Management */}
            {isAdmin && (
              <>
                <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                  <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Content</span>
                  <DotsIcon collapsed={collapsed} />
                </h3>
                <ul className="flex flex-col gap-1 mb-6">
                  <li>
                    <NavLink
                      to="/admin/pages"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {DOCUMENT_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Manage Pages
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </>
            )}

            {/* Admin: Products & Inventory */}
            {isAdmin && (
              <>
                <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                  <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Inventory</span>
                  <DotsIcon collapsed={collapsed} />
                </h3>
                <ul className="flex flex-col gap-1 mb-6">
                  <li>
                    <NavLink
                      to="/admin/product-packs"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {BOX_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Product Packs
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/product-uploads"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {CHECK_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Product Review
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </>
            )}

            {/* Admin: Communications */}
            {isAdmin && (
              <>
                <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                  <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Communication</span>
                  <DotsIcon collapsed={collapsed} />
                </h3>
                <ul className="flex flex-col gap-1 mb-6">
                  <li>
                    <NavLink
                      to="/admin/packages"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {ENVELOPE_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Subscription Packages
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/message-packs"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {ENVELOPE_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Message Packs (legacy)
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </>
            )}

            {/* Admin: Business & Infrastructure */}
            {isAdmin && (
              <>
                <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                  <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Operations</span>
                  <DotsIcon collapsed={collapsed} />
                </h3>
                <ul className="flex flex-col gap-1 mb-6">
                  <li>
                    <NavLink
                      to="/admin/server-access-tiers"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {DATABASE_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Access Tiers
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/topup-requests"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {SHOPPING_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Top-up Requests
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/page-accounts"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {USERS_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Page Accounts
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/adaptive-pipeline"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {WORKFLOW_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Message Pipeline
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/activity-log"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {WORKFLOW_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Activity Log
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/llm-stats"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {WORKFLOW_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            LLM Stats
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/ttfv"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {WORKFLOW_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            TTFV Metric
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </>
            )}

            {/* Settings */}
            <div>
              <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>System</span>
                <DotsIcon collapsed={collapsed} />
              </h3>
              <ul className="flex flex-col gap-1">
                <li>
                  <button
                    onClick={() => setOpenSection((s) => (s === "Settings" ? null : "Settings"))}
                    className={`menu-item group w-full ${openSection === "Settings" ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
                  >
                    <SettingsIcon active={openSection === "Settings"} />
                    <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>Settings</span>
                    <svg
                      className={[
                        "menu-item-arrow",
                        openSection === "Settings" ? "menu-item-arrow-active" : "menu-item-arrow-inactive",
                        collapsed ? "lg:hidden" : "",
                      ].join(" ")}
                      width="20" height="20" viewBox="0 0 20 20" fill="none"
                    >
                      <path d="M4.79175 7.39584L10.0001 12.6042L15.2084 7.39585"
                        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  {openSection === "Settings" && (
                    <ul className={`menu-dropdown ${collapsed ? "lg:hidden" : ""}`}>
                      <li>
                        <button
                          onClick={() => {
                            clearAuthState();
                            window.location.href = isAdmin ? "/login" : "/page/login";
                          }}
                          className="menu-dropdown-item menu-dropdown-item-inactive w-full text-left"
                        >
                          Sign Out
                        </button>
                      </li>
                    </ul>
                  )}
                </li>
              </ul>
            </div>

          </nav>
        </div>
      </aside>
    </>
  );
}
