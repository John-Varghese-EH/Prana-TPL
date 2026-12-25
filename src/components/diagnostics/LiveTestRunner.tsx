"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Play, XCircle } from "lucide-react";
import {
  runAllDiagnostics,
  type DiagnosticSuiteReport,
  type VerificationSubsystem,
} from "@/lib/diagnostics/liveVerifier";

const SUBSYSTEMS: VerificationSubsystem[] = [
  "Protocol & Codec",
  "Survival Router & Anti-Overtriage",
  "Routing Fallback, Voice & Telecom",
  "Clinical Standards & Statutory Privacy",
];

export function LiveTestRunner() {
  const [report, setReport] = useState<DiagnosticSuiteReport | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const run = () => {
    setReport(runAllDiagnostics());
  };

  useEffect(() => {
    setReport(runAllDiagnostics());
  }, []);

  return (
    <section className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            Live 18-Assertion Browser Verification Runner
          </h2>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            Executes real production codec, routing, voice, telecom, and FHIR/eDAR
            functions directly in the browser.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {report && (
            <div className="font-mono-data text-[11px] tabular-nums text-[#A1A1AA]">
              <span className={report.failedCount === 0 ? "text-[#10B981]" : "text-[#EF4444]"}>
                {report.passedCount}/{report.results.length} PASS
              </span>{" "}
              | {report.totalDurationMs.toFixed(1)} ms
            </div>
          )}
          <button
            type="button"
            onClick={run}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#FAFAFA] px-3 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
          >
            <Play className="h-3 w-3" strokeWidth={2} />
            Run All Verifications
          </button>
        </div>
      </div>

      {report && (
        <div className="divide-y divide-[#27272A]">
          {SUBSYSTEMS.map((sub) => {
            const items = report.results.filter((r) => r.subsystem === sub);
            return (
              <div key={sub} className="p-3.5">
                <div className="mb-2 font-mono-data text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                  {sub} ({items.filter((i) => i.passed).length}/{items.length})
                </div>
                <div className="space-y-1.5">
                  {items.map((item) => {
                    const isOpen = expandedId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-md border border-[#27272A] bg-[#09090B]"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : item.id)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[#18181B]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                            )}
                            {item.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                            )}
                            <span className="truncate font-medium text-[#FAFAFA]">
                              {item.name}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono-data text-[10px] tabular-nums text-[#71717A]">
                            {item.durationMs.toFixed(2)} ms
                          </span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-[#27272A] px-3 py-2 font-mono-data text-[11px] text-[#A1A1AA]">
                            {item.detail}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
