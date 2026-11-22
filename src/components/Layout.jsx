import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import NotificationStrip from "./NotificationStrip";
import { useMobileTables } from "../hooks/useMobileTables";

export default function Layout({ children }) {
  // false = sidebar full-width on desktop, hidden on mobile (default)
  // true  = sidebar collapsed to 90px on desktop, visible on mobile
  const [sidebarToggle, setSidebarToggle] = useState(false);
  useMobileTables();

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar sidebarToggle={sidebarToggle} setSidebarToggle={setSidebarToggle} />

      <div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <Header sidebarToggle={sidebarToggle} setSidebarToggle={setSidebarToggle} />

        <main className="flex-1 p-4 md:p-6 2xl:p-10">
          <NotificationStrip />
          <div className="mx-auto max-w-screen-2xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
