"use client";

import { useEffect, useState } from "react";
import { Clock, MessageSquarePlus } from "lucide-react";
import { AVPU_LABELS } from "@/lib/data/i18n";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import type { IncidentRecord } from "@/lib/types/domain";

interface IncidentFeedProps {
  incidents: IncidentRecord[];
  selectedId: string | null;
  onSelect: (incident: IncidentRecord) => void;
  onOpenSmsIngest: () => void;
}

function formatElapsed(createdAt: number, nowMs: number): string {
  const sec = Math.max(0, Math.floor((nowMs - createdAt) / 1000));
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function IncidentFeed({
  incidents,
  selectedId,
  onSelect,
  onOpenSmsIngest,
}: IncidentFeedProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "NEW" | "DISPATCHED" | "ARRIVED"
  >("ALL");

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const filtered =
    statusFilter === "ALL"
      ? incidents
      : incidents.filter((inc) => inc.status === statusFilter);

  return (
    <aside className="flex h-full flex-col overflow-hidden border-b border-[#27272A] bg-[#111113] lg:border-b-0 lg:border-r">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#27272A] px-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            Incident Queue
          </h2>
          <span className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
            {incidents.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenSmsIngest}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[10px] font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
        >
          <MessageSquarePlus className="h-3 w-3" strokeWidth={1.75} />
          Add SMS Report
        </button>
      </div>

      <div className="flex items-center gap-1 border-b border-[#27272A] px-2.5 py-1.5">
        {(["ALL", "NEW", "DISPATCHED", "ARRIVED"] as const).map((tab) => {
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                active
                  ? "bg-[#18181B] text-[#FAFAFA] ring-1 ring-[#3F3F46]"
                  : "text-[#71717A] hover:text-[#D4D4D8]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="flex-1 divide-y divide-[#27272A] overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-5 text-center">
            <p className="text-xs font-medium text-[#D4D4D8]">
              {incidents.length === 0
                ? "No live incidents in queue"
                : `No ${statusFilter.toLowerCase()} incidents`}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#71717A]">
              Submit a report from Field Triage or paste a 51-character offline
              SMS packet below.
            </p>
            <button
              type="button"
              onClick={onOpenSmsIngest}
              className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3.5 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Paste Offline SMS
            </button>
          </div>
        ) : (
          filtered.map((inc) => {
            const profile = classifyTraumaProfile(inc.triage);
            const selected = inc.id === selectedId;
            const dotColor =
              profile.key === "HEAD_NEURO"
                ? "bg-[#EF4444]"
                : profile.key === "HEMORRHAGE"
                ? "bg-[#D97706]"
                : "bg-[#10B981]";

            return (
              <button
                key={inc.id}
                type="button"
                onClick={() => onSelect(inc)}
                className={`w-full border-l-2 px-3.5 py-3 text-left transition-colors ${
                  selected
                    ? "border-l-[#FAFAFA] bg-[#18181B]"
                    : "border-l-transparent bg-transparent hover:bg-[#18181B]/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-data text-xs font-semibold tabular-nums text-[#FAFAFA]">
                    {inc.id}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-data text-[10px] font-medium text-[#D4D4D8]">
                    <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                    {profile.key === "HEAD_NEURO"
                      ? "CRITICAL"
                      : profile.key === "HEMORRHAGE"
                      ? "SEVERE"
                      : "MODERATE"}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#71717A]">
                  <span>
                    AVPU:{" "}
                    <strong className="font-medium text-[#D4D4D8]">
                      {AVPU_LABELS[inc.triage.avpu]}
                    </strong>{" "}
                    · {inc.triage.victimCount}v
                  </span>
                  <span className="font-mono-data inline-flex items-center gap-1 tabular-nums text-[#FAFAFA]">
                    <Clock className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
                    {nowMs === null ? "--:--" : formatElapsed(inc.createdAt, nowMs)}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between font-mono-data text-[10px]">
                  <span className="text-[#52525B]">{inc.source}</span>
                  <span
                    className={
                      inc.status === "DISPATCHED"
                        ? "text-[#10B981]"
                        : "text-[#A1A1AA]"
                    }
                  >
                    {inc.status}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
