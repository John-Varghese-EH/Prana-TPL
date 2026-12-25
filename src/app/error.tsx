"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw, ShieldAlert } from "lucide-react";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#F2F2F7] px-4 py-12 text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <div className="prana-tray-light w-full max-w-md">
        <div className="prana-card-light p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/25 bg-red-50 text-red-600 dark:border-red-500/35 dark:bg-red-950/30 dark:text-red-400">
            <AlertTriangle aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight">
            Something went wrong
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
            We hit an unexpected issue loading this view. You can retry right now
            or jump straight to emergency triage.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="prana-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-semibold text-[#09090B] hover:bg-[#F7F7FA] dark:border-white/[0.14] dark:bg-[#18181D] dark:text-[#FAFAFA] dark:hover:bg-[#222228]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              Try again
            </button>
            <Link
              href="/triage"
              className="prana-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#DC2626] px-5 text-xs font-semibold text-white hover:bg-[#EF4444]"
            >
              <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              Open Field Triage
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
