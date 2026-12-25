"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  hideThemeToggle?: boolean;
}

const NAV_ITEMS = [
  { href: "/triage", label: "Field Triage", icon: ShieldAlert },
  { href: "/dispatch", label: "Dispatch", icon: MapIcon },
  { href: "/hospital", label: "Hospital ER", icon: Building2 },
  { href: "/diagnostics", label: "Diagnostics", icon: TerminalSquare },
] as const;

export function TopNav({ variant, hideThemeToggle = false }: TopNavProps) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const { session, signOut } = useAuth();
  const dark = (variant ?? resolvedTheme) === "dark";

  const activeHref =
    NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.href ?? null;

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b ${
        dark
          ? "border-[#27272A] bg-[#09090B]/95 text-[#FAFAFA] backdrop-blur-md"
          : "border-[#E4E4E7] bg-[#FFFFFF]/95 text-[#09090B] backdrop-blur-md"
      }`}
    >
      <div className="flex h-12 w-full items-center justify-between gap-3 px-4">
        <div className="flex h-full items-center gap-6">
          <Link
            href="/"
            className="inline-flex items-center rounded-md py-1 pr-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FAFAFA]"
          >
            <PranaLogo variant={dark ? "dark" : "light"} size="sm" />
          </Link>

          <nav
            aria-label="Primary workspaces"
            className="hidden h-full items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === activeHref;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`relative inline-flex h-full items-center gap-1.5 px-3 text-[12.5px] font-medium tracking-[-0.01em] transition-colors ${
                    active
                      ? dark
                        ? "text-[#FAFAFA]"
                        : "text-[#09090B]"
                      : dark
                      ? "text-[#71717A] hover:text-[#D4D4D8]"
                      : "text-[#52525B] hover:text-[#09090B]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[2px] ${
                        dark ? "bg-[#FAFAFA]" : "bg-[#09090B]"
                      }`}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!hideThemeToggle && <ThemeToggle variant={dark ? "dark" : "light"} />}
          <SyncStatusBadge dark={dark} />
          {session ? (
            <button
              type="button"
              onClick={() => signOut()}
              title={`Signed in as ${session.email} (${session.role}). Click to sign out.`}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors ${
                dark
                  ? "border-[#27272A] bg-[#18181B] text-[#FAFAFA] hover:border-[#3F3F46]"
                  : "border-slate-400 bg-slate-200 text-slate-900 hover:bg-slate-300"
              }`}
            >
              <LogOut className="h-3 w-3" strokeWidth={1.75} />
              <span className="hidden sm:inline">
                {session.role === "HOSPITAL_OFFICER" ? "ER Officer" : "Dispatch"}
              </span>
            </button>
          ) : (
            <Link
              href="/login"
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                dark
                  ? "bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]"
                  : "border border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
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
        className={`flex items-center justify-around border-t md:hidden ${
          dark ? "border-[#27272A] bg-[#09090B]" : "border-[#E4E4E7] bg-[#FFFFFF]"
        }`}
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === activeHref;
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                active
                  ? dark
                    ? "text-[#FAFAFA]"
                    : "text-[#09090B]"
                  : dark
                  ? "text-[#71717A]"
                  : "text-[#52525B]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{label.split(" ")[0]}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] ${
                    dark ? "bg-[#FAFAFA]" : "bg-[#09090B]"
                  }`}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
