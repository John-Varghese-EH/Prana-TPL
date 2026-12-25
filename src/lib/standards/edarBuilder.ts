import { VEHICLE_CLASS_LABELS } from "@/lib/data/i18n";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import type { IncidentRecord, MergedHospital } from "@/lib/types/domain";

export interface EdarPreReport {
  schemaVersion: string;
  incidentId: string;
  gpsLat: number;
  gpsLon: number;
  utcTimestamp: string;
  vehicleClass: string;
  vehicleClassCode: number;
  helmetWorn: boolean;
  victimCount: number;
  severityClass: "CRITICAL" | "SEVERE" | "MODERATE";
  receivingHospitalId: string | null;
  receivingHospitalName: string | null;
  pmRahatWindowHours: 24 | 48;
  policeConfirmationStatus: "PENDING";
  dataProtection: {
    legalBasis: "DPDP Act 2023 Section 7(f) - Medical Emergency";
    piiStored: false;
    rahVeerOptIn: boolean;
    reporterHashAlgorithm: "SHA-256 salted";
    reporterHashDigest: string;
  };
}

export function determinePmRahatWindowHours(incident: IncidentRecord): 24 | 48 {
  const isLifeThreatening =
    incident.triage.avpu >= 2 ||
    incident.triage.unconscious ||
    incident.triage.airwayCompromise ||
    incident.triage.headInjury === 2 ||
    incident.triage.bleeding === 3;
  return isLifeThreatening ? 48 : 24;
}

export function buildEdarPreReport(
  incident: IncidentRecord,
  hospital?: MergedHospital
): EdarPreReport {
  const profile = classifyTraumaProfile(incident.triage);
  const severityClass: EdarPreReport["severityClass"] =
    profile.key === "HEAD_NEURO"
      ? "CRITICAL"
      : profile.key === "HEMORRHAGE"
      ? "SEVERE"
      : "MODERATE";

  return {
    schemaVersion: "eDAR-PreReport/1.0",
    incidentId: incident.id,
    gpsLat: Number(incident.lat.toFixed(6)),
    gpsLon: Number(incident.lon.toFixed(6)),
    utcTimestamp: new Date(incident.createdAt).toISOString(),
    vehicleClass: VEHICLE_CLASS_LABELS[incident.triage.vehicleClass] ?? "Unknown",
    vehicleClassCode: incident.triage.vehicleClass,
    helmetWorn: incident.triage.helmetWorn,
    victimCount: incident.triage.victimCount,
    severityClass,
    receivingHospitalId: hospital?.id ?? incident.assignedHospitalId ?? null,
    receivingHospitalName: hospital?.name ?? incident.assignedHospitalName ?? null,
    pmRahatWindowHours: determinePmRahatWindowHours(incident),
    policeConfirmationStatus: "PENDING",
    dataProtection: {
      legalBasis: "DPDP Act 2023 Section 7(f) - Medical Emergency",
      piiStored: false,
      rahVeerOptIn: incident.rahVeerOptIn,
      reporterHashAlgorithm: "SHA-256 salted",
      reporterHashDigest: incident.reporterHashHex,
    },
  };
}

export async function sha256SaltedHex(input: string): Promise<string> {
  const salted = `PRANA-DPDP-SEC7F-2023:${input}`;
  const data = new TextEncoder().encode(salted);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).toUpperCase().padStart(2, "0"))
      .join("");
  }
  const { createHash } = await import("crypto");
  return createHash("sha256").update(salted).digest("hex").toUpperCase();
}
