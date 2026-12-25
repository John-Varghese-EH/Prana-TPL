"use client";

import type { MouseEvent } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  useTheme,
  type ThemePreference,
} from "@/components/controls/ThemeProvider";

interface ThemeToggleProps {
  variant?: "light" | "dark";
}

const CYCLE: ThemePreference[] = ["system", "light", "dark"];

export function ThemeToggle({ variant = "light" }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const dark = variant === "dark";

  const nextTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const idx = CYCLE.indexOf(theme);
    const next = CYCLE[(idx + 1) % CYCLE.length] ?? "system";
    setTheme(next, { originEl: e.currentTarget, variant: "hexagon" });
  };

  const label =
    theme === "system" ? "System" : theme === "dark" ? "Dark" : "Light";

  return (
    <button
      type="button"
      onClick={nextTheme}
      title={`Theme: ${label} (click to switch)`}
      aria-label={`Switch theme (current: ${label})`}
      className={`prana-press inline-flex h-[30px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium tracking-[-0.01em] ${
        dark
          ? "border-white/15 bg-white/[0.07] text-[#E4E4E7] hover:bg-white/[0.12]"
          : "border-black/[0.08] bg-white/80 text-[#27272A] shadow-sm hover:bg-white dark:border-white/15 dark:bg-white/[0.07] dark:text-[#E4E4E7]"
      }`}
    >
      {theme === "system" ? (
        <Monitor className="h-3.5 w-3.5" strokeWidth={1.75} />
      ) : theme === "dark" ? (
        <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
      ) : (
        <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
