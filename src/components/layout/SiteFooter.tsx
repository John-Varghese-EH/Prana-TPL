"use client";

import Link from "next/link";
import { ArrowUpRight, Code2, Map as MapIcon } from "lucide-react";
import { useTheme } from "@/components/controls/ThemeProvider";
import { ThemeToggle } from "@/components/controls/ThemeToggle";
import { PranaLogo } from "@/components/layout/PranaLogo";

const WORKSPACE_LINKS = [
  { href: "/triage", label: "Field Triage PWA" },
  { href: "/dispatch", label: "Dispatch Command" },
  { href: "/hospital", label: "Hospital ER Console" },
  { href: "/board", label: "Operations Wallboard" },
  { href: "/diagnostics", label: "System Diagnostics" },
] as const;

const STANDARD_LINKS = [
  { href: "/diagnostics", label: "31-Byte SMS Frame" },
  { href: "/diagnostics", label: "CRC-16 Verification" },
  { href: "/hospital", label: "HL7 FHIR R4 Bundle" },
  { href: "/hospital", label: "eDAR Pre-Report" },
  { href: "/dispatch", label: "AIS-125 Assignment" },
] as const;

const COMPLIANCE_LINKS = [
  { href: "/legal#privacy", label: "Privacy (DPDP Sec 7f)" },
  { href: "/legal#good-samaritan", label: "Good Samaritan (134A)" },
  { href: "/legal#medical-disclaimer", label: "Medical Disclaimer" },
  { href: "/legal#terms", label: "Terms of Use" },
  { href: "/legal#security", label: "Security & Contact" },
] as const;

export function SiteFooter() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-6 pt-4 sm:px-6 sm:pb-10 sm:pt-8">
      <div className="prana-squircle rounded-2xl border border-black/[0.08] bg-white p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_20px_56px_-18px_rgba(0,0,0,0.09)] dark:border-white/[0.1] dark:bg-[#141418] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_64px_-18px_rgba(0,0,0,0.55)] sm:rounded-[26px] sm:p-8">
        <div className="grid grid-cols-1 gap-7 md:grid-cols-12 md:gap-10">
          {/* Brand & primary actions */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className="prana-press inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <PranaLogo variant={isDark ? "dark" : "light"} size="sm" />
            </Link>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
              Offline-resilient pre-hospital triage and capability-weighted
              hospital routing. Every dispatch checks live ER readiness first,
              with a{" "}
              <code className="whitespace-nowrap rounded border border-black/[0.08] bg-[#F7F7FA] px-1 py-0.5 font-mono-data text-[11px] text-[#09090B] dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-[#FAFAFA]">
                51-char SMS
              </code>{" "}
              fallback when data drops.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-5">
              <Link
                href="/triage"
                className="prana-btn-dark prana-press group inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium shadow-sm"
              >
                <span>Open Field Triage</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.75}
                />
              </Link>
              <Link
                href="/dispatch"
                className="prana-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-black/[0.09] bg-white px-3 text-xs font-medium text-[#09090B] hover:bg-[#F7F7FA] dark:border-white/[0.12] dark:bg-[#18181D] dark:text-[#FAFAFA] dark:hover:bg-[#222228]"
              >
                <MapIcon
                  className="h-3.5 w-3.5 text-[#52525B] dark:text-[#A1A1AA]"
                  strokeWidth={1.6}
                />
                <span>Dispatch Map</span>
              </Link>
            </div>
          </div>

          {/* 3-column link directory */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-6 border-t border-black/[0.07] pt-6 dark:border-white/[0.08] sm:grid-cols-3 sm:gap-8 sm:border-t-0 sm:pt-0 md:col-span-7">
            <div>
              <h3 className="font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:text-[11px]">
                Workspaces
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs text-[#52525B] dark:text-[#A1A1AA] sm:mt-3 sm:space-y-2.5">
                {WORKSPACE_LINKS.map(({ href, label }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="transition-colors hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:text-[11px]">
                Standards
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs text-[#52525B] dark:text-[#A1A1AA] sm:mt-3 sm:space-y-2.5">
                {STANDARD_LINKS.map(({ href, label }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="transition-colors hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 border-t border-black/[0.06] pt-5 dark:border-white/[0.08] sm:col-span-1 sm:border-t-0 sm:pt-0">
              <h3 className="font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:text-[11px]">
                Compliance
              </h3>
              <ul className="mt-2.5 grid grid-cols-2 gap-x-5 gap-y-2 text-xs text-[#52525B] dark:text-[#A1A1AA] sm:mt-3 sm:block sm:space-y-2.5">
                {COMPLIANCE_LINKS.map(({ href, label }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="transition-colors hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom metadata & theme switcher */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.07] pt-4 text-[11px] text-[#71717A] dark:border-white/[0.08] sm:mt-8 sm:gap-4 sm:pt-5 sm:text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>&copy; {year} PranaTPL - Pre-Hospital Trauma Dispatch &amp; Capability-Weighted Routing OS</span>
            <span aria-hidden="true">|</span>
            <span>DPDP Act 2023 Sec 7(f) &amp; Sec 8</span>
            <span aria-hidden="true" className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">MV Act Sec 134A</span>
            <span aria-hidden="true" className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">GIGW 3.0 / WCAG 2.1 AA</span>
            <span aria-hidden="true" className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">India Compute (bom1 / asia-south1)</span>
            <span aria-hidden="true">|</span>
            <Link
              href="/legal"
              className="font-medium text-[#09090B] hover:underline dark:text-[#FAFAFA]"
            >
              Legal &amp; Privacy
            </Link>
            <span aria-hidden="true">|</span>
            <a
              href={process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/John-Varghese-EH/PranaTPL"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#09090B] hover:underline dark:text-[#FAFAFA]"
            >
              <Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              GitHub Repository
            </a>
          </div>
          <div className="shrink-0">
            <ThemeToggle variant={isDark ? "dark" : "light"} />
          </div>
        </div>
      </div>
    </footer>
  );
}
