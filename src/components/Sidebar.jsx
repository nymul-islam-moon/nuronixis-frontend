import { useState } from "react";
import { useWaitingAlerts } from "../hooks/useWaitingAlerts";
import { NavLink, useLocation } from "react-router-dom";
import { logoutSession } from "../utils/clearCache";
import BrandLogo from "./BrandLogo";

const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuronixis";

/* ── One outline icon set (24px, 1.5 stroke) — one distinct icon per menu item ── */
const strokeIcon = (...paths) => (active) => (
  <svg
    className={active ? "text-brand-500 dark:text-brand-400" : "text-gray-500 group-hover:text-gray-700 dark:text-gray-400 dark:group-hover:text-gray-300"}
    width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  >
    {paths.map((d, i) => <path key={i} d={d} />)}
  </svg>
);

const GRID_ICON = strokeIcon("M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z");
const STOREFRONT_ICON = strokeIcon("M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z");
const REVIEW_ICON = strokeIcon("M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0118 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3l1.5 1.5 3-3.75");
const PACKAGE_ICON = strokeIcon("M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9");
const USERS_ICON = strokeIcon("M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z");
const BAG_ICON = strokeIcon("M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z");
const CART_ICON = strokeIcon("M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z");
const SHIELD_ICON = strokeIcon("M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z");
const TAG_ICON = strokeIcon("M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3zM6 6h.008v.008H6V6z");
const FLAG_ICON = strokeIcon("M3 3v18M3 4.5h13.5l-2.25 4.5 2.25 4.5H3");
const CARD_ICON = strokeIcon("M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z");

const PULSE_ICON = (active) => (
  <svg className={active ? "text-brand-500 dark:text-brand-400" : "text-gray-500 group-hover:text-gray-700 dark:text-gray-400 dark:group-hover:text-gray-300"} width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M3 12H7L10 4L14 20L17 12H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const MANAGER_MENU = [
  { key: "Pages", to: "/manager/pages", icon: STOREFRONT_ICON },
  { key: "Subscription Packages", to: "/manager/packages", icon: PACKAGE_ICON },
  { key: "My Requests", to: "/manager/requests", icon: SHIELD_ICON },
  { key: "My Profile", to: "/manager/profile", icon: USERS_ICON },
];

const MENU_ITEMS = [
  {
    key: "Dashboard",
    to: "/admin/dashboard",
    icon: GRID_ICON,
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
  const { pathname } = useLocation();
  const [openSection, setOpenSection] = useState(
    ["/admin/legal"].includes(pathname) ? "Settings" : null
  );

  /* true = 90px icon-only on desktop, visible on mobile */
  const collapsed = sidebarToggle;

  /* Detect user type from localStorage to show role-specific menu items */
  const isPageOwner = !!localStorage.getItem("page_token");
  const waiting = useWaitingAlerts(isPageOwner);
  const isManager = !!localStorage.getItem("admin_token") && localStorage.getItem("admin_role") === "manager";
  const isAdmin = !!localStorage.getItem("admin_token") && !isManager;

  return (
    <>
      {/* Mobile overlay — above the sticky header (z-99999) so the open drawer
          and its logo are never covered by it. */}
      {sidebarToggle && (
        <div
          className="fixed inset-0 z-[100000] bg-black/40 lg:hidden"
          onClick={() => setSidebarToggle(false)}
        />
      )}

      <aside
        className={[
          "sidebar fixed left-0 top-0 z-[100001] flex h-screen w-[290px] max-w-[85vw] flex-col overflow-y-hidden lg:z-[9998] lg:max-w-none",
          "border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900",
          "transition-all duration-300 ease-in-out",
          "lg:static lg:translate-x-0",
          collapsed ? "translate-x-0 lg:w-[90px]" : "-translate-x-full",
        ].join(" ")}
      >
        {/* ── Logo ── */}
        <div
          className={[
            "sidebar-header flex items-center gap-2 pt-5 pb-5 lg:pt-8 lg:pb-7 px-5 border-b border-gray-200 dark:border-gray-800",
            "justify-between",
            collapsed ? "lg:justify-center" : "",
          ].join(" ")}
        >
          {/* Full logo */}
          <a href="/" className={`logo flex items-center gap-2 ${collapsed ? "lg:hidden" : ""}`}>
            <BrandLogo className="flex-shrink-0 w-11 h-9" />
            <span className="text-xl font-bold text-gray-900 dark:text-white">{APP_NAME}</span>
          </a>

          {/* Icon-only logo (collapsed desktop) */}
          <a href="/" className={`logo-icon ${collapsed ? "lg:flex" : "hidden"} hidden items-center justify-center`}>
            <BrandLogo className="w-11 h-9" />
          </a>

          {/* Close (mobile drawer) */}
          <button
            onClick={() => setSidebarToggle(false)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-100 active:bg-gray-200 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-white/5 lg:hidden"
            aria-label="Close sidebar"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── Nav ── */}
        <div className="flex flex-col overflow-y-auto no-scrollbar duration-300 ease-linear">
          <nav className="px-4 py-4">

            {/* Manager account: its own short menu */}
            {isManager && (
              <ul className="flex flex-col gap-1 mb-6">
                {MANAGER_MENU.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {item.icon(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>{item.key}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}

            {/* Dashboard */}
            {!isManager && (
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
            )}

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
                          {BAG_ICON(isActive)}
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
                          {STOREFRONT_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Business Info
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/orders"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {CART_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Orders
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/waiting"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {USERS_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Waiting for you
                          </span>
                          {waiting.count > 0 && (
                            <span className={`ml-auto rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white ${collapsed ? "lg:hidden" : ""}`} data-testid="waiting-badge">
                              {waiting.count}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/flagged"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {FLAG_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Flagged customers
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/privacy-data"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {SHIELD_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Privacy &amp; data
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/page/subscription"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {CARD_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Subscription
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
                          {STOREFRONT_ICON(isActive)}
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
                      to="/admin/product-uploads"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {REVIEW_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Product Review
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/attributes"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {TAG_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Attributes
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
                          {PACKAGE_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Subscription Packages
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/customers"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {USERS_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Customers
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/deletion-requests"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {SHIELD_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Deletion requests
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/managers"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {USERS_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Managers
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/admin/manager-requests"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {CARD_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Manager requests
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </>
            )}

            {/* Settings (not for manager accounts) */}
            {!isManager && (
            <div>
              <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>System</span>
                <DotsIcon collapsed={collapsed} />
              </h3>
              <ul className="flex flex-col gap-1">
                {/* N50 — System Monitor (admin only) */}
                {isAdmin && (
                  <li>
                    <NavLink
                      to="/admin/system"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {PULSE_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            System Monitor
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                )}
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
                      {isAdmin && (
                        <li>
                          <NavLink
                            to="/admin/legal"
                            className={({ isActive }) =>
                              `menu-dropdown-item ${isActive ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"} w-full text-left`
                            }
                          >
                            Branding &amp; Legal
                          </NavLink>
                        </li>
                      )}
                      <li>
                        <button
                          onClick={() => {
                            window.location.href = logoutSession();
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
            )}

          </nav>
        </div>
      </aside>
    </>
  );
}
