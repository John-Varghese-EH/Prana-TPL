"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  runThemeTransition,
  type ThemeTransitionOptions,
} from "@/lib/themeTransition";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference, options?: ThemeTransitionOptions) => void;
}

const STORAGE_KEY = "prana_tpl_theme";

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const resolvedRef = useRef<ResolvedTheme>("light");

  useEffect(() => {
    let initial: ThemePreference = "system";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        initial = saved;
      }
    } catch {
      // ignore storage errors
    }

    const resolve = (pref: ThemePreference): ResolvedTheme =>
      pref === "system" ? getSystemTheme() : pref;

    setThemeState(initial);
    const nextResolved = resolve(initial);
    resolvedRef.current = nextResolved;
    setResolvedTheme(nextResolved);
    applyTheme(nextResolved);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      setThemeState((currentPref) => {
        if (currentPref === "system") {
          const sys = media.matches ? "dark" : "light";
          if (sys !== resolvedRef.current) {
            runThemeTransition(
              () => {
                resolvedRef.current = sys;
                setResolvedTheme(sys);
                applyTheme(sys);
              },
              { fromCenter: true, variant: "hexagon" }
            );
          }
        }
        return currentPref;
      });
    };

    media.addEventListener("change", onSystemChange);
    return () => media.removeEventListener("change", onSystemChange);
  }, []);

  const setTheme = useCallback(
    (next: ThemePreference, options?: ThemeTransitionOptions) => {
      const nextResolved = next === "system" ? getSystemTheme() : next;
      const persistAndUpdate = () => {
        setThemeState(next);
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // ignore storage errors
        }
        resolvedRef.current = nextResolved;
        setResolvedTheme(nextResolved);
        applyTheme(nextResolved);
      };

      if (nextResolved !== resolvedRef.current) {
        runThemeTransition(persistAndUpdate, {
          variant: "hexagon",
          ...options,
        });
      } else {
        persistAndUpdate();
      }
    },
    []
  );

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
