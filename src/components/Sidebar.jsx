import { useState } from "react";
import { currentNotificationRole, useActiveNotifications } from "../hooks/useNotifications";
import { useWaitingAlerts } from "../hooks/useWaitingAlerts";
import { useAiHealth } from "../hooks/useAiHealth";
import { useCustomersSheet } from "../hooks/useCustomersSheet";
import { NavLink, useLocation } from "react-router-dom";
import { logoutSession } from "../utils/clearCache";
import BrandLogo from "./BrandLogo";
import { APP_NAME, BAG_ICON, BELL_ICON, CARD_ICON, CART_ICON, CHAT_ICON, DotsIcon, KEY_ICON, MANAGER_MENU, MENU_ITEMS, PACKAGE_ICON, PULSE_ICON, REVIEW_ICON, SHIELD_ICON, STAR_ICON, STOREFRONT_ICON, SettingsIcon, TAG_ICON, USERS_ICON } from "./SidebarParts";

/* ── One outline icon set (24px, 1.5 stroke) — one distinct icon per menu item ── */

/* ── Settings icon ── */

/* ── Three-dots icon for collapsed group headers ── */

export default function Sidebar({ sidebarToggle, setSidebarToggle }) {
  const { pathname } = useLocation();
  const [openSection, setOpenSection] = useState(
    ["/console/legal", "/console/home-page"].includes(pathname) ? "Settings" : null
  );

  /* true = 90px icon-only on desktop, visible on mobile */
  const collapsed = sidebarToggle;

  /* Detect user type from localStorage to show role-specific menu items */
  const isPageOwner = !!localStorage.getItem("page_token");
  const waiting = useWaitingAlerts(isPageOwner);
  const isManager = !!localStorage.getItem("admin_token") && localStorage.getItem("admin_role") === "manager";
  const isAdmin = !!localStorage.getItem("admin_token") && !isManager;
  const aiHealth = useAiHealth(isAdmin);
  const activeNotifications = useActiveNotifications(currentNotificationRole());
  const customersSheet = useCustomersSheet(isAdmin).data;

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
          "sidebar fixed left-0 top-0 z-[100001] flex h-dvh w-[290px] max-w-[85vw] flex-col overflow-y-hidden lg:z-[9998] lg:max-w-none",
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
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain no-scrollbar duration-300 ease-linear">
          <nav className="px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">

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
                const itemRoute = item.key === "Dashboard" && isPageOwner ? "/shop" : item.to;
                return (
                  <li key={item.key}>
                    <NavLink
                      to={itemRoute}
                      end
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
                      to="/shop/products"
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
                      to="/shop/business"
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
                      to="/shop/orders"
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
                      to="/shop/messages"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {CHAT_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Messages
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/shop/waiting"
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
                      to="/shop/notifications"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {BELL_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Notifications
                          </span>
                          {activeNotifications > 0 && (
                            <span className={`ml-auto rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-extrabold text-white ${collapsed ? "lg:hidden" : ""}`} data-testid="sidebar-notification-count">
                              {activeNotifications > 99 ? "99+" : activeNotifications}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/shop/privacy"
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
                      to="/shop/review"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {STAR_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Review Nuronixis
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/shop/plan"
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
                      to="/console/pages"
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
                      to="/console/reviews"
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
                      to="/console/attributes"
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
                      to="/console/plans"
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
                    {/* Customers live in the super admin's Google Sheet: open it, or connect it in Schedulers. */}
                    {customersSheet?.connected ? (
                      <a
                        href={customersSheet.sheet_url}
                        target="_blank"
                        rel="noreferrer"
                        title="Open the Customers Google Sheet"
                        data-testid="customers-sheet-link"
                        className={`menu-item group menu-item-inactive ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
                      >
                        {USERS_ICON(false)}
                        <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>Customers ↗</span>
                      </a>
                    ) : (
                      <NavLink
                        to="/console/system?tab=schedulers"
                        title="Connect the Customers Google Sheet"
                        className={`menu-item group menu-item-inactive ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
                      >
                        {USERS_ICON(false)}
                        <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>Customers</span>
                      </NavLink>
                    )}
                  </li>
                  <li>
                    <NavLink
                      to="/console/deletion-requests"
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
                      to="/console/team"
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
                      to="/console/requests"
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
                {/* Notifications — super admin (managers have it in their menu) */}
                {isAdmin && (
                  <li>
                    <NavLink
                      to="/console/notifications"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {BELL_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            Notifications
                          </span>
                          {activeNotifications > 0 && (
                            <span className={`ml-auto rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-extrabold text-white ${collapsed ? "lg:hidden" : ""}`} data-testid="sidebar-notification-count">
                              {activeNotifications > 99 ? "99+" : activeNotifications}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                )}
                {/* AI API keys — super admin; the dot shows when the AI is not working */}
                {isAdmin && (
                  <li>
                    <NavLink
                      to="/console/ai-api"
                      className={({ isActive }) =>
                        `menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"} ${collapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {KEY_ICON(isActive)}
                          <span className={`menu-item-text ${collapsed ? "lg:hidden" : ""}`}>
                            AI API
                          </span>
                          {aiHealth.isProblem && (
                            <span className="ml-auto h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" data-testid="ai-api-dot" title={aiHealth.data?.message} />
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                )}
                {/* N50 — System Monitor (admin only) */}
                {isAdmin && (
                  <li>
                    <NavLink
                      to="/console/system"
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
                            to="/console/legal"
                            className={({ isActive }) =>
                              `menu-dropdown-item ${isActive ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"} w-full text-left`
                            }
                          >
                            Branding &amp; Legal
                          </NavLink>
                        </li>
                      )}
                      {isAdmin && (
                        <li>
                          <NavLink
                            to="/console/home-page"
                            className={({ isActive }) =>
                              `menu-dropdown-item ${isActive ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"} w-full text-left`
                            }
                          >
                            Home page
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
