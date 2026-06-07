import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    // Check local storage or match system preference
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  return (
    <button
      id="theme-toggler"
      onClick={() => setIsDarkMode(!isDarkMode)}
      className="p-2 mr-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
      title={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
      aria-label="Theme Toggle"
    >
      {isDarkMode ? (
        <Sun className="h-5 w-5 stroke-[2]" id="theme-sun-icon" />
      ) : (
        <Moon className="h-5 w-5 stroke-[2]" id="theme-moon-icon" />
      )}
    </button>
  );
}
