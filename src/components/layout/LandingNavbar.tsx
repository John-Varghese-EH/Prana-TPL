"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useAuth } from "@/components/controls/AuthProvider";
import {
  useTheme,
  type ThemePreference,
} from "@/components/controls/ThemeProvider";
import { PranaLogo } from "@/components/layout/PranaLogo";

const THEME_OPTIONS: ReadonlyArray<{
  id: ThemePreference;
  label: string;
  Icon: typeof Monitor;
}> = [
  { id: "system", label: "System", Icon: Monitor },
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
];

export function LandingNavbar() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { session, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const currentIdx = THEME_OPTIONS.findIndex((o) => o.id === theme);
  const currentOpt = THEME_OPTIONS[currentIdx] ?? THEME_OPTIONS[0]!;
  const nextOpt = THEME_OPTIONS[(currentIdx + 1) % THEME_OPTIONS.length]!;
  const CurrentIcon = currentOpt.Icon;

  // Over the dark hero video at scroll top, always render crisp light-on-dark chrome.
  const useLightText = !scrolled || resolvedTheme === "dark";

  return (
    <div
      className={`fixed inset-x-0 z-40 mx-auto transition-[max-width,padding,top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled ? "top-3 max-w-4xl px-3 sm:px-4" : "top-0 max-w-6xl px-4 sm:px-6"
      }`}
    >
      <header
        className={`flex w-full items-center justify-between gap-2 transition-[background-color,border-color,box-shadow,border-radius,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? "prana-squircle rounded-2xl border border-black/[0.09] bg-white/85 px-2.5 py-2 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#141418]/85 dark:shadow-[0_14px_40px_-10px_rgba(0,0,0,0.6)]"
            : "border border-transparent bg-transparent px-1 py-4 sm:px-2"
        }`}
      >
        <Link
          href="/"
          className="prana-press flex min-w-0 shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <PranaLogo variant={useLightText ? "dark" : "light"} size="sm" />
        </Link>

        <nav
          aria-label="Primary links"
          className={`hidden items-center gap-1 md:flex ${
            !scrolled
              ? "liquid-glass rounded-full px-1.5 py-1"
              : ""
          }`}
        >
          <Link
            href="/dispatch"
            className={`prana-press rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              useLightText
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-[#52525B] hover:bg-black/[0.05] hover:text-[#09090B]"
            }`}
          >
            Dispatch
          </Link>
          <Link
            href="/hospital"
            className={`prana-press rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              useLightText
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-[#52525B] hover:bg-black/[0.05] hover:text-[#09090B]"
            }`}
          >
            Hospital ER
          </Link>
          <Link
            href="/diagnostics"
            className={`prana-press rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              useLightText
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-[#52525B] hover:bg-black/[0.05] hover:text-[#09090B]"
            }`}
          >
            Diagnostics
          </Link>
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          {session ? (
            <button
              type="button"
              onClick={() => signOut()}
              className={`prana-press hidden rounded-full px-3 py-1.5 text-xs font-medium sm:inline-flex ${
                !scrolled
                  ? "liquid-glass text-white hover:bg-white/10"
                  : useLightText
                  ? "border border-white/[0.12] bg-[#18181D] text-white hover:bg-[#27272D]"
                  : "border border-black/[0.08] bg-white text-[#09090B] hover:bg-[#FAFAFA]"
              }`}
            >
              Sign Out
            </button>
          ) : (
            <Link
              href="/login"
              className={`prana-press hidden rounded-full px-3 py-1.5 text-xs font-medium sm:inline-flex ${
                !scrolled
                  ? "liquid-glass text-white hover:bg-white/10"
                  : useLightText
                  ? "text-white/80 hover:bg-white/10 hover:text-white"
                  : "text-[#52525B] hover:bg-black/[0.05] hover:text-[#09090B]"
              }`}
            >
              Sign In
            </Link>
          )}

          {/* Compact single-button theme cycler */}
          <button
            type="button"
            onClick={(e) =>
              setTheme(nextOpt.id, {
                originEl: e.currentTarget,
                variant: "hexagon",
              })
            }
            title={`Theme: ${currentOpt.label}. Click for ${nextOpt.label}.`}
            aria-label={`Theme: ${currentOpt.label}. Switch to ${nextOpt.label}`}
            className={`prana-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8 ${
              !scrolled
                ? "liquid-glass text-white hover:bg-white/10"
                : useLightText
                ? "border border-white/[0.12] bg-white/[0.07] text-white hover:bg-white/[0.12]"
                : "border border-black/[0.09] bg-white text-[#09090B] shadow-sm hover:bg-[#F4F4F5]"
            }`}
          >
            <CurrentIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <Link
            href="/triage"
            className={`prana-press inline-flex h-9 shrink-0 items-center rounded-full px-4 text-xs font-semibold shadow-sm sm:h-8 sm:px-3.5 ${
              useLightText ? "prana-btn-white" : "prana-btn-dark"
            }`}
          >
            <span className="sm:hidden">Triage</span>
            <span className="hidden sm:inline">Open Triage</span>
          </Link>
        </div>
      </header>
    </div>
  );
}
