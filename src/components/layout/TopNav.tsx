"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  Building2,
  LogOut,
  Map as MapIcon,
  ShieldAlert,
  TerminalSquare,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/components/controls/AuthProvider";
import { useTheme } from "@/components/controls/ThemeProvider";
import { ThemeToggle } from "@/components/controls/ThemeToggle";
import { PranaLogo } from "@/components/layout/PranaLogo";
import { SyncStatusBadge } from "@/components/layout/SyncStatusBadge";

interface TopNavProps {
  variant?: "light" | "dark";
}

const NAV_ITEMS = [
  { href: "/triage", label: "Field Triage", icon: ShieldAlert },
  { href: "/dispatch", label: "Dispatch", icon: MapIcon },
  { href: "/hospital", label: "Hospital ER", icon: Building2 },
  { href: "/diagnostics", label: "Diagnostics", icon: TerminalSquare },
] as const;

export function TopNav({ variant = "light" }: TopNavProps) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const { session, signOut } = useAuth();
  const dark = variant === "dark" || resolvedTheme === "dark";
  const railRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [thumb, setThumb] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const activeHref =
    NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.href ?? null;

  const measure = useCallback(() => {
    if (!activeHref) {
      setThumb((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const el = linkRefs.current[activeHref];
    if (!el) return;
    setThumb({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    });
  }, [activeHref]);

  useLayoutEffect(() => {
    measure();
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(rail);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <header
      className={`sticky top-0 z-40 w-full ${
        dark ? "prana-toolbar-dark text-[#FAFAFA]" : "prana-toolbar-light text-[#09090B]"
      }`}
    >
      <div className="mx-auto flex h-[58px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-5">
        <Link
          href="/"
          className="prana-press inline-flex items-center rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <PranaLogo variant={dark ? "dark" : "light"} size="sm" />
        </Link>

        <nav
          ref={railRef}
          aria-label="Primary workspaces"
          className={`relative hidden items-center md:flex ${
            dark ? "prana-segment-rail-dark" : "prana-segment-rail"
          }`}
        >
          {thumb.ready && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-[3px] bottom-[3px] rounded-full ${
                dark
                  ? "bg-[#2C2C33] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_6px_rgba(0,0,0,0.45)]"
                  : "bg-white shadow-[inset_0_1px_0_rgba(255,255,255,1),0_2px_6px_rgba(9,9,11,0.09),0_0_0_1px_rgba(9,9,11,0.04)]"
              }`}
              style={{
                transform: `translateX(${thumb.left}px)`,
                width: `${thumb.width}px`,
                transition:
                  "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          )}

          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref;
            return (
              <Link
                key={href}
                ref={(el) => {
                  linkRefs.current[href] = el;
                }}
                href={href}
                className={`prana-press relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium tracking-[-0.01em] transition-colors duration-200 ${
                  active
                    ? dark
                      ? "text-[#FAFAFA]"
                      : "text-[#09090B]"
                    : dark
                    ? "text-[#A1A1AA] hover:text-[#FAFAFA]"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle variant={dark ? "dark" : "light"} />
          <SyncStatusBadge dark={dark} />
          {session ? (
            <button
              type="button"
              onClick={() => signOut()}
              title={`Signed in as ${session.email} (${session.role}). Click to sign out.`}
              className={`prana-press inline-flex h-[30px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium ${
                dark
                  ? "border-white/15 bg-white/[0.08] text-[#FAFAFA] hover:bg-white/[0.14]"
                  : "border-black/[0.08] bg-white text-[#09090B] shadow-sm hover:bg-[#FAFAFA]"
              }`}
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">
                {session.role === "HOSPITAL_OFFICER" ? "ER Officer" : "Dispatch"}
              </span>
            </button>
          ) : (
            <Link
              href="/login"
              className={`prana-press inline-flex h-[30px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold ${
                dark
                  ? "border-white/15 bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]"
                  : "border-[#09090B] bg-[#09090B] text-[#FAFAFA] hover:bg-[#27272A]"
              }`}
            >
              <UserCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}
        </div>
      </div>

      {/* Compact mobile workspace switcher */}
      <nav
        aria-label="Mobile workspaces"
        className={`flex items-center justify-around border-t px-2 py-1.5 md:hidden ${
          dark
            ? "border-white/10 bg-[#070709]/95"
            : "border-black/[0.06] bg-[#F7F7FA]/95"
        }`}
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === activeHref;
          return (
            <Link
              key={href}
              href={href}
              className={`prana-press flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-medium ${
                active
                  ? dark
                    ? "bg-[#2C2C33] text-[#FAFAFA]"
                    : "bg-[#FFFFFF] text-[#09090B] shadow-sm ring-1 ring-black/[0.06]"
                  : dark
                  ? "text-[#A1A1AA]"
                  : "text-[#52525B]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
