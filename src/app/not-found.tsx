import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Map as MapIcon,
  ShieldAlert,
  TerminalSquare,
} from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";

const QUICK_ROUTES = [
  {
    href: "/dispatch",
    title: "Dispatch Command",
    desc: "Live map and routing",
    icon: MapIcon,
  },
  {
    href: "/hospital",
    title: "Hospital ER",
    desc: "Capacity and incoming briefs",
    icon: Building2,
  },
  {
    href: "/diagnostics",
    title: "Diagnostics",
    desc: "SMS frame and system checks",
    icon: TerminalSquare,
  },
  {
    href: "/board",
    title: "Wallboard",
    desc: "Operations TV display",
    icon: Activity,
  },
] as const;

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-3xl flex-col justify-center px-4 pb-24 pt-10 sm:px-6 md:pb-14">
        <div className="prana-tray-light w-full">
          <div className="prana-card-light overflow-hidden p-6 sm:p-10">
            <div className="flex flex-col items-start gap-6">
              <div
                aria-hidden="true"
                className="font-mono-data text-7xl font-bold leading-none tracking-tighter text-[#09090B] dark:text-[#FAFAFA] sm:text-8xl"
              >
                404
              </div>

              <div>
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#09090B] dark:text-[#FAFAFA] sm:text-3xl">
                  This page could not be found
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  The address may have changed or been typed incorrectly. If you
                  are reporting a road emergency, open Field Triage immediately
                  or jump to a workspace below.
                </p>
              </div>

              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                <Link
                  href="/triage"
                  className="prana-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-red-400/50 bg-gradient-to-b from-red-500 to-red-600 px-6 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_20px_-6px_rgba(220,38,38,0.5)] hover:from-red-400 hover:to-red-600"
                >
                  <ShieldAlert aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                  Open Field Triage
                </Link>
                <Link
                  href="/"
                  className="prana-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-black/[0.1] bg-white px-6 text-sm font-semibold text-[#09090B] hover:bg-[#F7F7FA] dark:border-white/[0.12] dark:bg-[#18181D] dark:text-[#FAFAFA] dark:hover:bg-[#222228]"
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                  Return Home
                </Link>
              </div>

              <div className="w-full border-t border-black/[0.07] pt-6 dark:border-white/[0.08]">
                <h2 className="mb-3 font-mono-data text-[10px] font-semibold uppercase tracking-[0.1em] text-[#71717A]">
                  Jump to Workspace
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {QUICK_ROUTES.map(({ href, title, desc, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      className="prana-press group flex items-center justify-between gap-3 rounded-xl border border-black/[0.07] bg-[#F7F7FA] p-3.5 transition-colors hover:border-black/[0.14] hover:bg-white dark:border-white/[0.08] dark:bg-[#111115] dark:hover:border-white/[0.16] dark:hover:bg-[#18181D]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/[0.07] bg-white text-[#09090B] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#FAFAFA]">
                          <Icon aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                            {title}
                          </div>
                          <div className="truncate text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                            {desc}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#09090B] dark:group-hover:text-[#FAFAFA]"
                        strokeWidth={1.75}
                      />
                    </Link>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-[#71717A]">
                For an active medical emergency in India, always call{" "}
                <strong className="font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                  108
                </strong>{" "}
                or{" "}
                <strong className="font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                  112
                </strong>{" "}
                directly.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
