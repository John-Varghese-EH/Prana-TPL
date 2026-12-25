"use client";

import { useEffect, useState } from "react";
import {
  Ambulance,
  ArrowRightLeft,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileJson,
  ShieldCheck,
  Square,
} from "lucide-react";
import {
  AVPU_LABELS,
  BLEEDING_LABELS,
  HEAD_INJURY_LABELS,
  VEHICLE_CLASS_LABELS,
} from "@/lib/data/i18n";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import { determinePmRahatWindowHours } from "@/lib/standards/edarBuilder";
import { buildTms2TreatmentId } from "@/lib/standards/fhirBuilder";
import type {
  EvaluatedHospital,
  IncidentRecord,
  MergedHospital,
} from "@/lib/types/domain";

const DIVERSION_REASONS = [
  { value: "TRAUMA_BAY_AT_CAPACITY", label: "Trauma Bay Full" },
  { value: "CT_SCANNER_UNAVAILABLE", label: "CT Scanner Offline" },
  { value: "BLOOD_BANK_DEPLETED", label: "Blood Bank Low / Empty" },
  { value: "NEUROSURGERY_TEAM_OCCUPIED", label: "Neurosurgery Busy" },
] as const;

export type DiversionReason = (typeof DIVERSION_REASONS)[number]["value"];

const MVAF_LABELS: Record<string, string> = {
  PENDING_ACK: "Awaiting ER Accept",
  AWAITING_POLICE_EDAR: "Waiting for Police eDAR",
  READY_FOR_TMS2: "Ready for Cashless Claim",
};

interface TraumaBriefCardProps {
  incident: IncidentRecord;
  hospital?: MergedHospital;
  alternateOptions?: EvaluatedHospital[];
  onInspectFhir: () => void;
  onInspectEdar: () => void;
  onAccept?: () => void;
  onRedirectWithReason?: (targetHospitalId: string, reason: DiversionReason) => void;
  onToggleChecklist?: (itemKey: string, nextVal: boolean) => void;
  onConfirmPoliceEdar?: () => void;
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
  hospital,
  alternateOptions = [],
  onInspectFhir,
  onInspectEdar,
  onAccept,
  onRedirectWithReason,
  onToggleChecklist,
  onConfirmPoliceEdar,
}: TraumaBriefCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [redirectOpen, setRedirectOpen] = useState(false);
  const [selectedAltId, setSelectedAltId] = useState<string>(
    alternateOptions[0]?.hospital.id ?? ""
  );
  const [reason, setReason] = useState<DiversionReason>("TRAUMA_BAY_AT_CAPACITY");

  const profile = classifyTraumaProfile(incident.triage);
  const windowHours =
    incident.pmRahatWindowHours ?? determinePmRahatWindowHours(incident);
  const tms2Id = buildTms2TreatmentId(incident);

  const dispatchedAt = incident.dispatchedAt ?? incident.createdAt;
  const etaTargetMs = dispatchedAt + (incident.etaMinutes ?? 12) * 60 * 1000;
  const admissionExpiryMs = incident.createdAt + 24 * 3600 * 1000;
  const policeExpiryMs = incident.createdAt + windowHours * 3600 * 1000;
  const admissionLeftMs = admissionExpiryMs - nowMs;

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selectedAltId && alternateOptions[0]) {
      setSelectedAltId(alternateOptions[0].hospital.id);
    }
  }, [alternateOptions, selectedAltId]);

  const checklistItems: Array<{ key: string; label: string }> = [
    { key: "resus_bay", label: "Trauma Resuscitation Bay Cleared" },
  ];
  if (incident.triage.headInjury >= 1 || incident.triage.avpu >= 2) {
    checklistItems.push({ key: "ct_bay", label: "24x7 CT Bay Cleared" });
  }
  if (incident.triage.headInjury === 2) {
    checklistItems.push({ key: "neuro_team", label: "Neurosurgery Team Paged" });
  }
  if (incident.triage.bleeding >= 2) {
    checklistItems.push({
      key: "blood_mtp",
      label: "O-Negative / MTP Blood Units Staged",
    });
  }
  if (incident.triage.airwayCompromise || incident.triage.unconscious) {
    checklistItems.push({
      key: "airway_kit",
      label: "Airway & Cervical Collar Kit Ready",
    });
  }

  const admissionBadge =
    admissionLeftMs <= 0
      ? { label: "WINDOW EXCEEDED", cls: "border-[#DC2626]/40 bg-[#DC2626]/15 text-[#FCA5A5]" }
      : admissionLeftMs < 4 * 3600 * 1000
      ? { label: "URGENT <4H", cls: "border-[#D97706]/40 bg-[#D97706]/15 text-[#FCD34D]" }
      : { label: "ELIGIBLE", cls: "border-[#059669]/40 bg-[#059669]/15 text-[#6EE7B7]" };

  const mvafStatus = incident.edarPoliceConfirmedAt
    ? "READY_FOR_TMS2"
    : incident.hospitalAckStatus === "ACCEPTED"
    ? "AWAITING_POLICE_EDAR"
    : "PENDING_ACK";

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
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-data text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {incident.id}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 text-[10px] font-medium text-[#FAFAFA]">
              <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
              {profile.label}
            </span>
            {incident.transferType === "SECONDARY_IHT" && (
              <span className="rounded border border-[#D97706]/40 bg-[#D97706]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FCD34D]">
                Hospital Transfer
              </span>
            )}
            {incident.hospitalAckStatus === "ACCEPTED" && (
              <span className="rounded border border-[#059669]/40 bg-[#059669]/15 px-2 py-0.5 text-[10px] font-semibold text-[#6EE7B7]">
                Accepted
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#71717A]">
            <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
              <Ambulance className="h-3 w-3" strokeWidth={1.75} />
              {incident.ambulanceType === "TYPE_D_ALS"
                ? "Type D (ALS)"
                : "Type C (BLS)"}
            </span>
            <span>|</span>
            <span>
              {VEHICLE_CLASS_LABELS[incident.triage.vehicleClass]} (
              {incident.triage.victimCount} victim
              {incident.triage.victimCount > 1 ? "s" : ""})
            </span>
            <span>|</span>
            <span className="font-mono-data text-[10px] text-[#A1A1AA]">
              ETA {formatCountdown(etaTargetMs, nowMs)}
            </span>
          </div>
        </div>
      </div>

      {/* PM-RAHAT Cashless Trauma Compliance Panel */}
      <div className="border-b border-[#27272A] bg-[#09090B] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
            PM-RAHAT Cashless Trauma Compliance
          </span>
          <span className="font-mono-data text-[10px] text-[#A1A1AA]">
            Coverage Cap: Rs. 1,50,000 | Max Duration: 7 Days
          </span>
        </div>

        {hospital && !hospital.pmRahatEmpaneled && (
          <div className="mt-2 rounded border border-[#D97706]/40 bg-[#D97706]/10 px-2.5 py-1.5 text-[11px] text-[#FCD34D]">
            Stabilization Only - Non-Empanelled Facility (Transfer to PM-RAHAT Hospital for Rs. 1.5L Cashless Cover)
          </div>
        )}

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-md border border-[#27272A] bg-[#111113] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                24h Admission Clock
              </span>
              <span className={`rounded border px-1.5 py-0.5 font-mono-data text-[9px] font-semibold ${admissionBadge.cls}`}>
                {admissionBadge.label}
              </span>
            </div>
            <div className="font-mono-data mt-1 text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {formatCountdown(admissionExpiryMs, nowMs)} remaining
            </div>
          </div>

          <div className="rounded-md border border-[#27272A] bg-[#111113] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                Police eDAR ({windowHours}h Window)
              </span>
              {incident.edarPoliceConfirmedAt ? (
                <span className="rounded border border-[#059669]/40 bg-[#059669]/15 px-1.5 py-0.5 font-mono-data text-[9px] font-semibold text-[#6EE7B7]">
                  CONFIRMED
                </span>
              ) : onConfirmPoliceEdar ? (
                <button
                  type="button"
                  onClick={onConfirmPoliceEdar}
                  className="rounded border border-[#3F3F46] bg-[#18181B] px-1.5 py-0.5 font-mono-data text-[9px] font-semibold text-[#FAFAFA] hover:bg-[#27272A]"
                >
                  Mark Police eDAR Confirmed
                </button>
              ) : null}
            </div>
            <div className="font-mono-data mt-1 text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {incident.edarPoliceConfirmedAt
                ? "POLICE CONFIRMED - MVAF CLAIM READY"
                : `${formatCountdown(policeExpiryMs, nowMs)} remaining`}
            </div>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono-data text-[10px] text-[#71717A]">
          <span>
            TMS 2.0 ID: <strong className="text-[#D4D4D8]">{tms2Id}</strong>
          </span>
          <span>
            Cashless Claim:{" "}
            <strong className="text-[#D4D4D8]">
              {MVAF_LABELS[mvafStatus] ?? mvafStatus}
            </strong>
          </span>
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

      {/* Interactive Pre-Arrival Standby Checklist */}
      <div className="border-b border-[#27272A] px-4 py-3">
        <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
          Pre-Arrival Trauma Bay Standby Checklist
        </div>
        <div className="flex flex-wrap gap-1.5">
          {checklistItems.map((item) => {
            const checked = Boolean(incident.erStandbyChecklist?.[item.key]);
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={checked}
                onClick={() => onToggleChecklist?.(item.key, !checked)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  checked
                    ? "border-[#059669]/40 bg-[#059669]/15 text-[#6EE7B7]"
                    : "border-[#27272A] bg-[#09090B] text-[#D4D4D8] hover:border-[#3F3F46]"
                }`}
              >
                {checked ? (
                  <CheckSquare className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
                ) : (
                  <Square className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Redirect / Divert Referral Panel */}
      {redirectOpen && alternateOptions.length > 0 && (
        <div className="space-y-2.5 border-b border-[#27272A] bg-[#18181B] px-4 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FCD34D]">
            <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Redirect / Divert Referral
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              aria-label="Select alternate receiving hospital"
              value={selectedAltId}
              onChange={(e) => setSelectedAltId(e.target.value)}
              className="rounded-md border border-[#3F3F46] bg-[#09090B] px-2.5 py-2 text-xs text-[#FAFAFA]"
            >
              {alternateOptions.map((alt) => (
                <option key={alt.hospital.id} value={alt.hospital.id}>
                  {alt.hospital.shortName} | ETA {alt.effectiveDriveMin.toFixed(0)}m | TPL{" "}
                  {alt.hospital.tplScore.toFixed(2)} | S{" "}
                  {(alt.survivalScore * 100).toFixed(1)}%
                </option>
              ))}
            </select>
            <select
              aria-label="Select diversion reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as DiversionReason)}
              className="rounded-md border border-[#3F3F46] bg-[#09090B] px-2.5 py-2 font-mono-data text-[11px] text-[#FAFAFA]"
            >
              {DIVERSION_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRedirectOpen(false)}
              className="rounded-md border border-[#3F3F46] bg-[#09090B] px-3 py-1.5 text-[11px] font-medium text-[#D4D4D8]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedAltId && onRedirectWithReason) {
                  onRedirectWithReason(selectedAltId, reason);
                  setRedirectOpen(false);
                }
              }}
              className="rounded-md bg-[#D97706] px-3 py-1.5 text-[11px] font-semibold text-[#09090B]"
            >
              Confirm Redirection
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#09090B] px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono-data text-[10px] tabular-nums text-[#71717A]">
          <Clock className="h-3 w-3" strokeWidth={1.75} />
          Readiness Idx:{" "}
          <strong className="text-[#FAFAFA]">
            {((incident.survivalScore ?? 0) * 100).toFixed(1)}%
          </strong>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {onAccept && incident.hospitalAckStatus !== "ACCEPTED" && (
            <button
              type="button"
              onClick={onAccept}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-[#FAFAFA] px-3 text-[11px] font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Accept Trauma Arrival
            </button>
          )}
          {onRedirectWithReason && incident.hospitalAckStatus !== "ACCEPTED" && (
            <button
              type="button"
              onClick={() => setRedirectOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#D97706]/40 bg-[#18181B] px-3 text-[11px] font-medium text-[#FCD34D] hover:border-[#D97706]"
            >
              <ArrowRightLeft className="h-3 w-3" strokeWidth={1.75} />
              Redirect Referral
            </button>
          )}
          <button
            type="button"
            onClick={onInspectFhir}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[11px] font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
          >
            <FileJson className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
            FHIR R4 Bundle (JSON)
          </button>
          <button
            type="button"
            onClick={onInspectEdar}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[11px] font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
          >
            <FileJson className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
            Police eDAR Pre-Report (JSON)
          </button>
        </div>
      </div>
    </article>
  );
}
