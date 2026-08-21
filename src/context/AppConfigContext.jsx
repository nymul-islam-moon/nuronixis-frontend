import { createContext, useContext, useEffect, useState } from "react";

const AppConfigContext = createContext();

export function AppConfigProvider({ children }) {
  const [appName, setAppName] = useState("CueBee");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch("http://localhost:8000/health");
        const data = await response.json();
        if (data.data?.app_name) {
          setAppName(data.data.app_name);
        }
      } catch (error) {
        console.warn("Failed to fetch app config, using default:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, []);

  return (
    <AppConfigContext.Provider value={{ appName, loading }}>
      {children}
    </AppConfigContext.Provider>
  );
}

export function useAppConfig() {
  const context = useContext(AppConfigContext);
  if (!context) {
    throw new Error("useAppConfig must be used within AppConfigProvider");
  }
  return context;
}
