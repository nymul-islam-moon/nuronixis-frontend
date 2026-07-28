import { NavLink, useNavigate } from "react-router-dom";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    to: "/dashboard",
    icon: (
      <svg className="fill-current" width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
        <path d="M6.10322 0.956299H2.53135C1.6751 0.956299 0.981445 1.64995 0.981445 2.50620V6.07808C0.981445 6.93433 1.6751 7.62808 2.53135 7.62808H6.10322C6.95947 7.62808 7.65322 6.93433 7.65322 6.07808V2.50620C7.65322 1.64995 6.95947 0.956299 6.10322 0.956299Z" />
        <path d="M15.4667 0.956299H11.8948C11.0386 0.956299 10.3449 1.64995 10.3449 2.50620V6.07808C10.3449 6.93433 11.0386 7.62808 11.8948 7.62808H15.4667C16.323 7.62808 17.0167 6.93433 17.0167 6.07808V2.50620C17.0167 1.64995 16.323 0.956299 15.4667 0.956299Z" />
        <path d="M6.10322 10.3781H2.53135C1.6751 10.3781 0.981445 11.0718 0.981445 11.9280V15.4999C0.981445 16.3562 1.6751 17.0499 2.53135 17.0499H6.10322C6.95947 17.0499 7.65322 16.3562 7.65322 15.4999V11.9280C7.65322 11.0718 6.95947 10.3781 6.10322 10.3781Z" />
        <path d="M15.4667 10.3781H11.8948C11.0386 10.3781 10.3449 11.0718 10.3449 11.9280V15.4999C10.3449 16.3562 11.0386 17.0499 11.8948 17.0499H15.4667C16.323 17.0499 17.0167 16.3562 17.0167 15.4999V11.9280C17.0167 11.0718 16.323 10.3781 15.4667 10.3781Z" />
      </svg>
    ),
  },
  {
    label: "Customers",
    to: "/customers",
    icon: (
      <svg className="fill-current" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
      </svg>
    ),
  },
  {
    label: "Pages",
    to: "/pages",
    icon: (
      <svg className="fill-current" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
      </svg>
    ),
  },
  {
    label: "Plans",
    to: "/plans",
    icon: (
      <svg className="fill-current" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z" />
      </svg>
    ),
  },
  {
    label: "Subscriptions",
    to: "/subscriptions",
    icon: (
      <svg className="fill-current" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm-1 14.414l-3.707-3.707 1.414-1.414L11 13.586l4.293-4.293 1.414 1.414L11 16.414z" />
      </svg>
    ),
  },
];

export default function Sidebar({ open, setOpen }) {
  const navigate = useNavigate();

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-30 flex h-screen flex-col bg-sidebar
          transition-all duration-300 ease-in-out
          ${open ? "w-72.5 translate-x-0" : "-translate-x-full lg:translate-x-0 lg:w-72.5"}
          lg:static lg:translate-x-0
        `}
        style={{ width: open ? "18rem" : undefined }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-6 py-5.5 lg:py-6.5 border-b border-sidebar-hover">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-white font-bold text-xl tracking-tight">CueBee</span>
          </div>

          <button
            onClick={() => setOpen(false)}
            className="hidden lg:hidden text-gray-400 hover:text-white"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-4 py-6">
          <div>
            <h3 className="mb-4 ml-4 text-xs font-semibold uppercase tracking-widest text-bodydark2">
              Main Menu
            </h3>
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-150
                      ${isActive
                        ? "bg-sidebar-hover text-white"
                        : "text-bodydark1 hover:bg-sidebar-hover hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={`flex-shrink-0 ${isActive ? "text-white" : "text-bodydark2 group-hover:text-white"}`}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <h3 className="mb-4 ml-4 text-xs font-semibold uppercase tracking-widest text-bodydark2">
              Settings
            </h3>
            <ul className="space-y-1">
              <li>
                <button
                  onClick={() => {
                    localStorage.removeItem("admin_token");
                    navigate("/login", { replace: true });
                  }}
                  className="w-full group flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-bodydark1 hover:bg-sidebar-hover hover:text-white transition-all duration-150"
                >
                  <span className="flex-shrink-0 text-bodydark2 group-hover:text-white">
                    <svg className="fill-current" width="18" height="18" viewBox="0 0 24 24">
                      <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                    </svg>
                  </span>
                  <span>Sign Out</span>
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </aside>
    </>
  );
}
