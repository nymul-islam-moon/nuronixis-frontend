import { useState } from "react";
import { NavLink } from "react-router-dom";

/* ── Each icon is a function (isActive) => <svg> so the fill class can go directly on the svg ── */
const MENU_ITEMS = [
  {
    key: "Dashboard",
    to: "/dashboard",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M5.5 3.25C4.25736 3.25 3.25 4.25736 3.25 5.5V8.99998C3.25 10.2426 4.25736 11.25 5.5 11.25H9C10.2426 11.25 11.25 10.2426 11.25 8.99998V5.5C11.25 4.25736 10.2426 3.25 9 3.25H5.5ZM4.75 5.5C4.75 5.08579 5.08579 4.75 5.5 4.75H9C9.41421 4.75 9.75 5.08579 9.75 5.5V8.99998C9.75 9.41419 9.41421 9.74998 9 9.74998H5.5C5.08579 9.74998 4.75 9.41419 4.75 8.99998V5.5ZM5.5 12.75C4.25736 12.75 3.25 13.7574 3.25 15V18.5C3.25 19.7426 4.25736 20.75 5.5 20.75H9C10.2426 20.75 11.25 19.7427 11.25 18.5V15C11.25 13.7574 10.2426 12.75 9 12.75H5.5ZM4.75 15C4.75 14.5858 5.08579 14.25 5.5 14.25H9C9.41421 14.25 9.75 14.5858 9.75 15V18.5C9.75 18.9142 9.41421 19.25 9 19.25H5.5C5.08579 19.25 4.75 18.9142 4.75 18.5V15ZM12.75 5.5C12.75 4.25736 13.7574 3.25 15 3.25H18.5C19.7426 3.25 20.75 4.25736 20.75 5.5V8.99998C20.75 10.2426 19.7426 11.25 18.5 11.25H15C13.7574 11.25 12.75 10.2426 12.75 8.99998V5.5ZM15 4.75C14.5858 4.75 14.25 5.08579 14.25 5.5V8.99998C14.25 9.41419 14.5858 9.74998 15 9.74998H18.5C18.9142 9.74998 19.25 9.41419 19.25 8.99998V5.5C19.25 5.08579 18.9142 4.75 18.5 4.75H15ZM15 12.75C13.7574 12.75 12.75 13.7574 12.75 15V18.5C12.75 19.7426 13.7574 20.75 15 20.75H18.5C19.7426 20.75 20.75 19.7427 20.75 18.5V15C20.75 13.7574 19.7426 12.75 18.5 12.75H15ZM14.25 15C14.25 14.5858 14.5858 14.25 15 14.25H18.5C18.9142 14.25 19.25 14.5858 19.25 15V18.5C19.25 18.9142 18.9142 19.25 18.5 19.25H15C14.5858 19.25 14.25 18.9142 14.25 18.5V15Z"
        />
      </svg>
    ),
  },
  {
    key: "Pages",
    to: "/pages",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M8.50391 4.25C8.50391 3.83579 8.83969 3.5 9.25391 3.5H15.2777C15.4766 3.5 15.6674 3.57902 15.8081 3.71967L18.2807 6.19234C18.4214 6.333 18.5004 6.52376 18.5004 6.72268V16.75C18.5004 17.1642 18.1646 17.5 17.7504 17.5H16.248V17.4993H14.748V17.5H9.25391C8.83969 17.5 8.50391 17.1642 8.50391 16.75V4.25ZM14.748 19H9.25391C8.01126 19 7.00391 17.9926 7.00391 16.75V6.49854H6.24805C5.83383 6.49854 5.49805 6.83432 5.49805 7.24854V19.75C5.49805 20.1642 5.83383 20.5 6.24805 20.5H13.998C14.4123 20.5 14.748 20.1642 14.748 19.75L14.748 19ZM7.00391 4.99854V4.25C7.00391 3.00736 8.01127 2 9.25391 2H15.2777C15.8745 2 16.4468 2.23705 16.8687 2.659L19.3414 5.13168C19.7634 5.55364 20.0004 6.12594 20.0004 6.72268V16.75C20.0004 17.9926 18.9931 19 17.7504 19H16.248L16.248 19.75C16.248 20.9926 15.2407 22 13.998 22H6.24805C5.00541 22 3.99805 20.9926 3.99805 19.75V7.24854C3.99805 6.00589 5.00541 4.99854 6.24805 4.99854H7.00391Z"
        />
      </svg>
    ),
  },
  {
    key: "Server Access",
    to: "/server-access-tiers",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M4 4h16v6H4V4zm0 10h16v6H4v-6zm3 3a1 1 0 100-2 1 1 0 000 2zm-1-10a1 1 0 112 0 1 1 0 01-2 0z"
        />
      </svg>
    ),
  },
  {
    key: "Product Packs",
    to: "/product-packs",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M12 2l9 4v6c0 5.55-3.84 10.74-9 12-5.16-1.26-9-6.45-9-12V6l9-4zm-4 8l4-2 4 2v2l-4 2-4-2v-2z"
        />
      </svg>
    ),
  },
  {
    key: "Page Accounts",
    to: "/page-accounts",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M12 2a5 5 0 100 10 5 5 0 000-10zm-9 20a9 9 0 0118 0H3z"
        />
      </svg>
    ),
  },
  {
    key: "Message Packs",
    to: "/message-packs",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm0 4l8 5 8-5V6l-8 5-8-5v2z"
        />
      </svg>
    ),
  },
  {
    key: "Adaptive Pipeline",
    to: "/adaptive-pipeline",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M12 2a1 1 0 011 1v3.07A7 7 0 0118.93 12H22a1 1 0 010 2h-3.07A7 7 0 0113 20.93V22a1 1 0 01-2 0v-1.07A7 7 0 015.07 14H2a1 1 0 010-2h3.07A7 7 0 0111 6.07V3a1 1 0 011-1zm0 6a5 5 0 100 10 5 5 0 000-10zm0 3a2 2 0 110 4 2 2 0 010-4z"
        />
      </svg>
    ),
  },
  {
    key: "Business Info",
    to: "/page/business-info",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M5 3a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2H5zm0 2h14v4H5V5zm0 6h14v8H5v-8zm2 2a1 1 0 100 2h4a1 1 0 100-2H7z"
        />
      </svg>
    ),
  },
  {
    key: "Products",
    to: "/page/products",
    icon: (active) => (
      <svg
        className={active
          ? "fill-brand-500 dark:fill-brand-400"
          : "fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"}
        width="24" height="24" viewBox="0 0 24 24" fill="none"
      >
        <path fillRule="evenodd" clipRule="evenodd"
          d="M9 2a2 2 0 00-2 2v4H5a2 2 0 00-2 2v11a2 2 0 002 2h14a2 2 0 002-2V10a2 2 0 00-2-2h-2V4a2 2 0 00-2-2H9zm0 2h6v4H9V4zm-4 8h14v11H5V12zm2 2a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2zm-8 4a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2z"
        />
      </svg>
    ),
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
  const [expandedPages, setExpandedPages] = useState(false);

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

            {/* MENU group */}
            <div>
              <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Menu</span>
                <DotsIcon collapsed={collapsed} />
              </h3>
              <ul className="flex flex-col gap-1 mb-6">
                {MENU_ITEMS.filter(item => {
                  // Page owners only see dashboard, products, and business info
                  if (isPageOwner) return ["Dashboard", "Products", "Business Info"].includes(item.key);
                  // Admins see all except subscription items
                  if (isAdmin) return !["Server Access", "Product Packs", "Message Packs", "Business Info", "Products"].includes(item.key);
                  return true;
                }).map((item) => {
                  // Override dashboard route based on role
                  const itemRoute = item.key === "Dashboard" && isPageOwner ? "/page/dashboard" : item.to;

                  // Special handling for Pages: make it collapsible for admins
                  if (item.key === "Pages" && isAdmin) {
                    return (
                      <li key={item.key}>
                        <button
                          onClick={() => setExpandedPages(!expandedPages)}
                          className={`menu-item group w-full ${expandedPages ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
                        >
                          {item.icon(expandedPages)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            {item.key}
                          </span>
                          <svg
                            className={[
                              "menu-item-arrow",
                              expandedPages ? "menu-item-arrow-active" : "menu-item-arrow-inactive",
                              collapsed ? "lg:hidden" : "",
                            ].join(" ")}
                            width="20" height="20" viewBox="0 0 20 20" fill="none"
                          >
                            <path d="M4.79175 7.39584L10.0001 12.6042L15.2084 7.39585"
                              stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                        {expandedPages && !collapsed && (
                          <ul className="menu-dropdown">
                            <li>
                              <NavLink
                                to="/pages"
                                className={({ isActive }) =>
                                  `menu-dropdown-item ${isActive ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"}`
                                }
                              >
                                📄 Manage Pages
                              </NavLink>
                            </li>
                            <li>
                              <NavLink
                                to="/admin/product-uploads"
                                className={({ isActive }) =>
                                  `menu-dropdown-item ${isActive ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"}`
                                }
                              >
                                🔍 Product Review
                              </NavLink>
                            </li>
                          </ul>
                        )}
                      </li>
                    );
                  }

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
            </div>

            {/* OTHERS group */}
            <div>
              <h3 className="mb-4 text-xs font-semibold uppercase leading-5 text-gray-400">
                <span className={`menu-group-title ${collapsed ? "lg:hidden" : ""}`}>Others</span>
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
                            localStorage.removeItem("admin_token");
                            localStorage.removeItem("admin_name");
                            localStorage.removeItem("admin_email");
                            localStorage.removeItem("page_token");
                            localStorage.removeItem("page_username");
                            localStorage.removeItem("page_name");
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
