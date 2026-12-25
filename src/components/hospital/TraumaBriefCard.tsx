"use client";

import { useEffect, useState } from "react";
import {
  Ambulance,
  CheckSquare,
  Clock,
  FileJson,
  ShieldCheck,
} from "lucide-react";
import {
  AVPU_LABELS,
  BLEEDING_LABELS,
  HEAD_INJURY_LABELS,
  VEHICLE_CLASS_LABELS,
} from "@/lib/data/i18n";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import { determinePmRahatWindowHours } from "@/lib/standards/edarBuilder";
import type { IncidentRecord } from "@/lib/types/domain";

interface TraumaBriefCardProps {
  incident: IncidentRecord;
  onInspectFhir: () => void;
  onInspectEdar: () => void;
  onAccept?: () => void;
  onRedirect?: () => void;
}

function formatCountdown(targetMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TraumaBriefCard({
  incident,
  onInspectFhir,
  onInspectEdar,
  onAccept,
  onRedirect,
}: TraumaBriefCardProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const profile = classifyTraumaProfile(incident.triage);
  const windowHours =
    incident.pmRahatWindowHours ?? determinePmRahatWindowHours(incident);

  const dispatchedAt = incident.dispatchedAt ?? incident.createdAt;
  const etaTargetMs = dispatchedAt + (incident.etaMinutes ?? 12) * 60 * 1000;
  const pmRahatExpiryMs = incident.createdAt + windowHours * 3600 * 1000;

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const standbyChecklist: string[] = ["Trauma Resuscitation Bay"];
  if (incident.triage.headInjury >= 1 || incident.triage.avpu >= 2) {
    standbyChecklist.push("24x7 CT Head Bay");
  }
  if (incident.triage.headInjury === 2) {
    standbyChecklist.push("Neurosurgery Team");
  }
  if (incident.triage.bleeding >= 2) {
    standbyChecklist.push("Blood Bank / MTP");
  }
  if (incident.triage.airwayCompromise || incident.triage.unconscious) {
    standbyChecklist.push("Airway Cart & Intubation");
  }

  const dotColor =
    profile.key === "HEAD_NEURO"
      ? "bg-[#EF4444]"
      : profile.key === "HEMORRHAGE"
      ? "bg-[#D97706]"
      : "bg-[#10B981]";

  return (
    <article className="overflow-hidden rounded-lg border border-[#27272A] bg-[#111113]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] px-4 py-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono-data text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {incident.id}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 text-[10px] font-medium text-[#FAFAFA]">
              <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
              {profile.label}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#71717A]">
            <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
              <Ambulance className="h-3 w-3" strokeWidth={1.75} />
              {incident.ambulanceType === "TYPE_D_ALS"
                ? "Type D (ALS)"
                : "Type C (BLS)"}
            </span>
            <span>·</span>
            <span>
              {VEHICLE_CLASS_LABELS[incident.triage.vehicleClass]} ({incident.triage.victimCount} victim{incident.triage.victimCount > 1 ? "s" : ""})
            </span>
          </div>
        </div>

        <div className="flex items-center divide-x divide-[#27272A] rounded-md border border-[#27272A] bg-[#09090B]">
          <div className="px-3 py-1.5 text-right">
            <div className="text-[9px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Arrival ETA
            </div>
            <div className="font-mono-data text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {formatCountdown(etaTargetMs, nowMs)}
            </div>
          </div>

          <div className="px-3 py-1.5 text-right">
            <div className="flex items-center justify-end gap-1 text-[9px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              <ShieldCheck className="h-2.5 w-2.5 text-[#10B981]" strokeWidth={1.75} />
              PM-RAHAT {windowHours}h
            </div>
            <div className="font-mono-data text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {formatCountdown(pmRahatExpiryMs, nowMs)}
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Triage Summary */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#27272A] border-b border-[#27272A] sm:grid-cols-4 sm:divide-y-0">
        <div className="px-4 py-2.5">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">AVPU</div>
          <div className="mt-0.5 text-xs font-medium text-[#FAFAFA]">
            {AVPU_LABELS[incident.triage.avpu]}
          </div>
        </div>
        <div className="px-4 py-2.5">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">Bleeding</div>
          <div className="mt-0.5 text-xs font-medium text-[#FAFAFA]">
            {BLEEDING_LABELS[incident.triage.bleeding]}
          </div>
        </div>
        <div className="px-4 py-2.5">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">Head / Spine</div>
          <div className="mt-0.5 text-xs font-medium text-[#FAFAFA]">
            {HEAD_INJURY_LABELS[incident.triage.headInjury]}
          </div>
        </div>
        <div className="px-4 py-2.5">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">Airway / Helmet</div>
          <div className="mt-0.5 text-xs font-medium text-[#FAFAFA]">
            {incident.triage.airwayCompromise ? (
              <span className="text-[#EF4444]">Blocked</span>
            ) : (
              "Clear"
            )}{" "}
            / {incident.triage.helmetWorn ? "Yes" : "No"}
          </div>
        </div>
      </div>

      {/* Standby Checklist */}
      <div className="border-b border-[#27272A] px-4 py-3">
        <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
          Pre-Arrival Standby Checklist
        </div>
        <div className="flex flex-wrap gap-1.5">
          {standbyChecklist.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2 py-1 text-[11px] font-medium text-[#D4D4D8]"
            >
              <CheckSquare className="h-3 w-3 text-[#10B981]" strokeWidth={1.75} />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Standards Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#09090B] px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono-data text-[10px] tabular-nums text-[#71717A]">
          <Clock className="h-3 w-3" strokeWidth={1.75} />
          Survival S:{" "}
          <strong className="text-[#FAFAFA]">
            {((incident.survivalScore ?? 0) * 100).toFixed(1)}%
          </strong>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {onAccept && incident.status !== "ARRIVED" && (
            <button
              type="button"
              onClick={onAccept}
              className="inline-flex h-7 items-center rounded-md bg-[#FAFAFA] px-2.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
            >
              Accept Arrival
            </button>
          )}
          {onRedirect && incident.status !== "ARRIVED" && (
            <button
              type="button"
              onClick={onRedirect}
              className="inline-flex h-7 items-center rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[11px] font-medium text-[#D97706] hover:border-[#3F3F46]"
            >
              Redirect Next Best
            </button>
          )}
          <button
            type="button"
            onClick={onInspectFhir}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[11px] font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
          >
            <FileJson className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
            HL7 FHIR R4
          </button>
          <button
            type="button"
            onClick={onInspectEdar}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[11px] font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
          >
            <FileJson className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
            eDAR
          </button>
        </div>
      </div>
    </article>
  );
}
