import { useCallback, useState } from "react";

type Theme = "light" | "dark";
const KEY = "offergrid.theme";

function readInitial(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Light by default; remembers the choice. The class is applied to <html> at toggle time. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readInitial);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* storage unavailable: the choice just won't persist */
      }
      return next;
    });
  }, []);

  return { theme, toggle };
}
