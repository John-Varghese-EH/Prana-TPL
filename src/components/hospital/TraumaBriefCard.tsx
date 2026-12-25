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

  return (
    <article className="prana-card-light p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F4F5] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-data text-sm font-semibold text-[#09090B]">
              {incident.id}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                profile.key === "HEAD_NEURO"
                  ? "border-[#DC2626]/25 bg-[#FEF2F2] text-[#B91C1C]"
                  : profile.key === "HEMORRHAGE"
                  ? "border-[#D97706]/25 bg-[#FFFBEB] text-[#B45309]"
                  : "border-[#059669]/25 bg-[#ECFDF5] text-[#047857]"
              }`}
            >
              {profile.label}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
            <span className="inline-flex items-center gap-1">
              <Ambulance className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
              {incident.ambulanceType === "TYPE_D_ALS"
                ? "Type D (ALS)"
                : "Type C (BLS)"}
            </span>
            <span>|</span>
            <span>
              {VEHICLE_CLASS_LABELS[incident.triage.vehicleClass]} ({incident.triage.victimCount} victim{incident.triage.victimCount > 1 ? "s" : ""})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] px-3 py-1.5 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#1D4ED8]">
              Arrival ETA
            </div>
            <div className="font-mono-data text-sm font-semibold text-[#09090B]">
              {formatCountdown(etaTargetMs, nowMs)}
            </div>
          </div>

          <div className="rounded-xl border border-[#059669]/25 bg-[#ECFDF5] px-3 py-1.5 text-right">
            <div className="flex items-center justify-end gap-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#047857]">
              <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
              PM-RAHAT {windowHours}h
            </div>
            <div className="font-mono-data text-sm font-semibold text-[#065F46]">
              {formatCountdown(pmRahatExpiryMs, nowMs)}
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Triage Summary */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2">
          <div className="text-[10px] text-[#52525B]">AVPU</div>
          <div className="text-xs font-semibold text-[#09090B]">
            {AVPU_LABELS[incident.triage.avpu]}
          </div>
        </div>
        <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2">
          <div className="text-[10px] text-[#52525B]">Bleeding</div>
          <div className="text-xs font-semibold text-[#09090B]">
            {BLEEDING_LABELS[incident.triage.bleeding]}
          </div>
        </div>
        <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2">
          <div className="text-[10px] text-[#52525B]">Head / Spine</div>
          <div className="text-xs font-semibold text-[#09090B]">
            {HEAD_INJURY_LABELS[incident.triage.headInjury]}
          </div>
        </div>
        <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2">
          <div className="text-[10px] text-[#52525B]">Airway / Helmet</div>
          <div className="text-xs font-semibold text-[#09090B]">
            {incident.triage.airwayCompromise ? "Blocked" : "Clear"} /{" "}
            {incident.triage.helmetWorn ? "Yes" : "No"}
          </div>
        </div>
      </div>

      {/* Standby Checklist */}
      <div className="mt-3">
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#52525B]">
          Pre-Arrival Standby Checklist
        </div>
        <div className="flex flex-wrap gap-1.5">
          {standbyChecklist.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#09090B]"
            >
              <CheckSquare className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Standards Actions */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F4F5] pt-3">
        <span className="inline-flex items-center gap-1 font-mono-data text-[10px] text-[#71717A]">
          <Clock className="h-3 w-3" strokeWidth={1.75} />
          Survival S: {((incident.survivalScore ?? 0) * 100).toFixed(1)}%
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {onAccept && incident.status !== "ARRIVED" && (
            <button
              type="button"
              onClick={onAccept}
              className="prana-press inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#047857]"
            >
              Accept Arrival
            </button>
          )}
          {onRedirect && incident.status !== "ARRIVED" && (
            <button
              type="button"
              onClick={onRedirect}
              className="prana-press inline-flex items-center gap-1 rounded-lg border border-[#D97706]/35 bg-[#FFFBEB] px-3 py-1.5 text-[11px] font-semibold text-[#B45309] hover:bg-[#FEF3C7]"
            >
              Redirect Next Best
            </button>
          )}
          <button
            type="button"
            onClick={onInspectFhir}
            className="prana-press inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
          >
            <FileJson className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
            HL7 FHIR R4
          </button>
          <button
            type="button"
            onClick={onInspectEdar}
            className="prana-press inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
          >
            <FileJson className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
            eDAR
          </button>
        </div>
      </div>
    </article>
  );
}
