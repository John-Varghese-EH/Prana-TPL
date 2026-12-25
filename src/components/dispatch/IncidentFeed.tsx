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
  const [nowMs, setNowMs] = useState(Date.now());
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "NEW" | "DISPATCHED" | "ARRIVED"
  >("ALL");

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const filtered =
    statusFilter === "ALL"
      ? incidents
      : incidents.filter((inc) => inc.status === statusFilter);

  return (
    <aside className="prana-card-light flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#E4E4E7] px-3.5 py-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#09090B]">
            Incident Queue
          </h2>
          <p className="font-mono-data text-[11px] text-[#52525B]">
            {incidents.length} active record{incidents.length === 1 ? "" : "s"}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSmsIngest}
          className="prana-press inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB]/25 bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          Ingest SMS
        </button>
      </div>

      <div className="flex items-center gap-1 border-b border-[#E4E4E7] px-2.5 py-2">
        {(["ALL", "NEW", "DISPATCHED", "ARRIVED"] as const).map((tab) => {
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`prana-press rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                active
                  ? "bg-[#09090B] text-[#FAFAFA]"
                  : "text-[#52525B] hover:bg-black/[0.05]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] p-4 text-center">
            <p className="text-xs font-medium text-[#09090B]">
              {incidents.length === 0
                ? "No live incidents in queue"
                : `No ${statusFilter.toLowerCase()} incidents`}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#52525B]">
              Submit a report from Field Triage or click Ingest SMS to decode a
              51-character PRANA1| packet.
            </p>
          </div>
        ) : (
          filtered.map((inc) => {
            const profile = classifyTraumaProfile(inc.triage);
            const selected = inc.id === selectedId;
            const badgeClass =
              profile.key === "HEAD_NEURO"
                ? "border-[#DC2626]/25 bg-[#FEF2F2] text-[#B91C1C]"
                : profile.key === "HEMORRHAGE"
                ? "border-[#D97706]/25 bg-[#FFFBEB] text-[#B45309]"
                : "border-[#059669]/25 bg-[#ECFDF5] text-[#047857]";

            return (
              <button
                key={inc.id}
                type="button"
                onClick={() => onSelect(inc)}
                className={`prana-press w-full rounded-xl border p-3 text-left ${
                  selected
                    ? "border-[#2563EB] bg-[#EFF6FF]/60 shadow-sm"
                    : "border-[#E4E4E7] bg-[#FFFFFF] hover:border-[#D4D4D8]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-data text-xs font-semibold text-[#09090B]">
                    {inc.id}
                  </span>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                  >
                    {profile.key === "HEAD_NEURO"
                      ? "CRITICAL"
                      : profile.key === "HEMORRHAGE"
                      ? "SEVERE"
                      : "MODERATE"}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#52525B]">
                  <span>
                    AVPU: <strong className="text-[#09090B]">{AVPU_LABELS[inc.triage.avpu]}</strong>
                    {" | "}
                    {inc.triage.victimCount} victim{inc.triage.victimCount > 1 ? "s" : ""}
                  </span>
                  <span className="font-mono-data inline-flex items-center gap-1 text-[#09090B]">
                    <Clock className="h-3 w-3 text-[#DC2626]" strokeWidth={1.75} />
                    {formatElapsed(inc.createdAt, nowMs)}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-[#F4F4F5] pt-1.5 text-[10px]">
                  <span className="font-mono-data text-[#71717A]">{inc.source}</span>
                  <span
                    className={`font-semibold ${
                      inc.status === "DISPATCHED"
                        ? "text-[#059669]"
                        : "text-[#2563EB]"
                    }`}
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
