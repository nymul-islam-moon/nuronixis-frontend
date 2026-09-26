import { useDarkMode } from "../context/DarkModeContext";

export default function ThemeToggle() {
  const { dark, toggle } = useDarkMode();

  return (
    <button
      onClick={toggle}
      className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {dark ? (
        <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4.22 1.78a1 1 0 011.39 0l.707.707a1 1 0 01-1.39 1.39L15.22 5.22a1 1 0 010-1.39zm2.83 2.83a1 1 0 01-1.39 1.39l-.707-.707a1 1 0 011.39-1.39l.707.707zm0 2.83a1 1 0 001.39 0 1 1 0 000-1.39l-.707-.707a1 1 0 10-1.39 1.39l.707.707zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.55a1 1 0 011.39 0l.707.707a1 1 0 01-1.39 1.39L5.05 7.94a1 1 0 010-1.39zM5 11a1 1 0 100-2H4a1 1 0 100 2h1zM4.22 17.78a1 1 0 011.39 0l.707.707a1 1 0 01-1.39 1.39l-.707-.707a1 1 0 010-1.39zm2.83-2.83a1 1 0 001.39 0 1 1 0 000-1.39L7.05 12.95a1 1 0 10-1.39 1.39l.707.707zM10 15a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" clipRule="evenodd" d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
        </svg>
      )}
    </button>
  );
}
