"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutGrid,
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
  { href: "/triage", label: "Triage", mobileLabel: "Triage", icon: ShieldAlert },
  { href: "/dispatch", label: "Dispatch", mobileLabel: "Dispatch", icon: MapIcon },
  { href: "/hospital", label: "Hospital ER", mobileLabel: "ER", icon: Building2 },
  { href: "/board", label: "Board", mobileLabel: "Board", icon: LayoutGrid },
  { href: "/diagnostics", label: "Diagnostics", mobileLabel: "Diag", icon: TerminalSquare },
] as const;

export function TopNav({ variant }: TopNavProps) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const { session, signOut } = useAuth();
  const dark = (variant ?? resolvedTheme) === "dark";

  const activeHref =
    NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.href ?? null;

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b ${
          dark
            ? "border-[#27272A] bg-[#09090B]/95 text-[#FAFAFA] backdrop-blur-md"
            : "border-slate-200 bg-white/95 text-[#09090B] backdrop-blur-md"
        }`}
      >
        <div className="flex h-[52px] w-full items-center justify-between gap-2 px-4 md:h-12">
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

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle variant={dark ? "dark" : "light"} />
            <SyncStatusBadge dark={dark} />
            {session ? (
              <button
                type="button"
                onClick={() => signOut()}
                title={`Signed in as ${session.email} (${session.role}). Click to sign out.`}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-[11px] font-medium transition-colors sm:h-7 sm:w-auto sm:gap-1.5 sm:px-2.5 ${
                  dark
                    ? "border-[#27272A] bg-[#18181B] text-[#FAFAFA] hover:border-[#3F3F46]"
                    : "border-slate-400 bg-slate-200 text-slate-900 hover:bg-slate-300"
                }`}
              >
                <LogOut className="h-3.5 w-3.5 sm:h-3 sm:w-3" strokeWidth={1.75} />
                <span className="hidden sm:inline">
                  {session.role === "HOSPITAL_OFFICER" ? "ER Officer" : "Dispatch"}
                </span>
              </button>
            ) : (
              <Link
                href="/login"
                aria-label="Sign In"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-[11px] font-semibold transition-colors sm:h-7 sm:w-auto sm:gap-1.5 sm:px-2.5 ${
                  dark
                    ? "bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]"
                    : "border border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                <UserCircle2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Fixed Native-Style Bottom Tab Bar (Mobile < md) */}
      <nav
        aria-label="Mobile workspaces"
        className="fixed inset-x-0 bottom-0 z-50 flex min-h-[64px] items-stretch border-t border-slate-200 bg-white/95 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#09090B]/95 md:hidden"
      >
        {NAV_ITEMS.map(({ href, mobileLabel, icon: Icon }) => {
          const active = href === activeHref;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[48px] flex-1 touch-manipulation flex-col items-center justify-center gap-0.5 pt-1 text-[10px] font-medium transition-colors active:scale-[0.96] ${
                active
                  ? "text-slate-950 dark:text-white"
                  : "text-slate-500 dark:text-zinc-500"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-7 rounded-full bg-slate-950 dark:bg-white"
                />
              )}
              <Icon
                className={`h-5 w-5 ${
                  active ? "text-slate-950 dark:text-white" : "text-slate-400 dark:text-zinc-500"
                }`}
                strokeWidth={active ? 2 : 1.65}
              />
              <span className="leading-none">{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
