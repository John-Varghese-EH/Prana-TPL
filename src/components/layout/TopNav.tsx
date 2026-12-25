"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Map as MapIcon,
  ShieldAlert,
  TerminalSquare,
} from "lucide-react";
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
  const dark = variant === "dark";

  return (
    <header
      className={`sticky top-0 z-40 h-14 w-full ${
        dark ? "prana-toolbar-dark text-[#FAFAFA]" : "prana-toolbar-light text-[#09090B]"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="prana-press inline-flex items-center rounded-lg py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <PranaLogo variant={variant} size="sm" />
        </Link>

        <nav
          aria-label="Primary workspaces"
          className={`hidden items-center md:flex ${
            dark ? "prana-segment-rail-dark" : "prana-segment-rail"
          }`}
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`prana-press inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium tracking-[-0.01em] ${
                  active
                    ? dark
                      ? "prana-segment-active-dark"
                      : "prana-segment-active"
                    : dark
                    ? "rounded-[9px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    : "rounded-[9px] text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <SyncStatusBadge dark={dark} />
        </div>
      </div>

      {/* Compact mobile workspace switcher bar */}
      <nav
        aria-label="Mobile workspaces"
        className={`flex items-center justify-around border-t px-2 py-1.5 md:hidden ${
          dark
            ? "border-white/10 bg-[#09090B]/95"
            : "border-[#E4E4E7] bg-[#FAFAFA]/95"
        }`}
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`prana-press flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium ${
                active
                  ? dark
                    ? "bg-[#27272A] text-[#FAFAFA]"
                    : "bg-[#FFFFFF] text-[#09090B] shadow-sm ring-1 ring-[#E4E4E7]"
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
