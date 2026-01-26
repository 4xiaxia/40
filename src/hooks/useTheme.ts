import { useState, useEffect, useCallback } from "react";

type Theme = "original" | "clay";

interface UseThemeReturn {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export function useTheme(): UseThemeReturn {
  const [theme, setThemeState] = useState<Theme>(() => {
    // Check localStorage first, then system preference
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("chat-theme") as Theme;
      if (saved) return saved;

      // Default to clay theme for new users
      return "clay";
    }
    return "clay";
  });

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    if (typeof window !== "undefined") {
      localStorage.setItem("chat-theme", newTheme);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "original" ? "clay" : "original");
  }, [theme, setTheme]);

  // Apply theme class to body
  useEffect(() => {
    const body = document.body;
    if (theme === "clay") {
      body.classList.add("clay-theme");
      body.classList.remove("original-theme");
    } else {
      body.classList.add("original-theme");
      body.classList.remove("clay-theme");
    }
  }, [theme]);

  return { theme, setTheme, toggleTheme };
}

// Hook for checking if clay theme is active
export function useClayTheme(): boolean {
  const [isClay, setIsClay] = useState(false);

  useEffect(() => {
    const checkClayTheme = () => {
      setIsClay(document.body.classList.contains("clay-theme"));
    };

    // Initial check
    checkClayTheme();

    // Listen for theme changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "attributes" && mutation.attributeName === "class") {
          checkClayTheme();
        }
      });
    });

    observer.observe(document.body, { attributes: true });

    return () => observer.disconnect();
  }, []);

  return isClay;
}
