import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const DarkModeContext = createContext(null);

function getPanelFromPath(pathname) {
  // Saved per panel; the keys stay "admin" / "page" so earlier choices are kept.
  if (pathname.startsWith("/console") || pathname.startsWith("/admin") || pathname.startsWith("/manager")) return "admin";
  if (pathname.startsWith("/shop") || pathname.startsWith("/page")) return "page";
  return "public";
}

function getStorageKey(panel) {
  return `dark_mode_${panel}`;
}

export function DarkModeProvider({ children }) {
  const location = useLocation();
  const panel = getPanelFromPath(location.pathname);
  const storageKey = getStorageKey(panel);

  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    return saved ? saved === "true" : false;
  });

  useEffect(() => {
    const newPanel = getPanelFromPath(location.pathname);
    const newStorageKey = getStorageKey(newPanel);
    const saved = localStorage.getItem(newStorageKey);
    setDark(saved ? saved === "true" : false);
  }, [location.pathname]);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem(storageKey, String(dark));
  }, [dark, storageKey]);

  return (
    <DarkModeContext.Provider value={{ dark, toggle: () => setDark((d) => !d), panel }}>
      {children}
    </DarkModeContext.Provider>
  );
}

export function useDarkMode() {
  return useContext(DarkModeContext);
}
