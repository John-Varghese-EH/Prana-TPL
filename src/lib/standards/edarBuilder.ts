import { VEHICLE_CLASS_LABELS } from "@/lib/data/i18n";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import { buildTms2TreatmentId } from "@/lib/standards/fhirBuilder";
import type { IncidentRecord, MergedHospital } from "@/lib/types/domain";

export interface EdarPreReport {
  schema: "MoRTH-eDAR-PreReport-v1.0";
  incidentId: string;
  accidentUtcIso: string;
  accidentIstIso: string;
  corridor: "NH-16 Khordha-Bhubaneswar-Cuttack";
  gps: {
    lat: number;
    lon: number;
    precisionMeters: number;
  };
  crashProfile: {
    vehicleClass: string;
    helmetWorn: boolean;
    victimCount: number;
    entrapmentReported: boolean;
    injurySeverityClass: "CRITICAL" | "SEVERE" | "MODERATE";
    telemetrySource: "HUMAN_MANUAL" | "IMU_SENSOR";
  };
  dispatchMetadata: {
    ais125AmbulanceClass: string;
    ingestChannel: string;
    receivingHospitalId: string | null;
    receivingHospitalName: string | null;
    receivingHospitalTpl: number | null;
    transferType: "PRIMARY" | "SECONDARY_IHT";
  };
  pmRahatTracking: {
    empanelled: boolean;
    admissionWindowHours: 24;
    policeConfirmationWindowHours: 24 | 48;
    policeConfirmationStatus: "PENDING" | "CONFIRMED";
    tms2TreatmentId: string;
    coverageCapInr: 150000;
  };
  statutoryCompliance: {
    goodSamaritanLaw: "Motor Vehicles Act Section 134A (G.S.R. 594(E))";
    reporterSaltedHash: string;
    rahVeerOptIn: boolean;
    piiEmbedded: false;
    dpdpLegalBasis: "DPDP Act 2023 Section 7(f) - Medical Emergency";
    sec8Safeguards: "Zero-PII Broadcast, TLS 1.3, Purpose-Limited Retention";
  };
}

export function determinePmRahatWindowHours(incident: IncidentRecord): 24 | 48 {
  const profile = classifyTraumaProfile(incident.triage);
  return profile.key === "HEAD_NEURO" || profile.key === "HEMORRHAGE" ? 48 : 24;
}

export function buildEdarPreReport(
  incident: IncidentRecord,
  hospital?: MergedHospital
): EdarPreReport {
  const profile = classifyTraumaProfile(incident.triage);
  const injurySeverityClass: EdarPreReport["crashProfile"]["injurySeverityClass"] =
    profile.key === "HEAD_NEURO"
      ? "CRITICAL"
      : profile.key === "HEMORRHAGE"
      ? "SEVERE"
      : "MODERATE";

  const isManual =
    incident.classifierConfidence === 255 ||
    (incident.peakImpactG10 === null &&
      incident.deltaVKmh === null &&
      incident.tiltDeg === null);

  const istString = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(incident.createdAt));

  return {
    schema: "MoRTH-eDAR-PreReport-v1.0",
    incidentId: incident.id,
    accidentUtcIso: new Date(incident.createdAt).toISOString(),
    accidentIstIso: istString,
    corridor: "NH-16 Khordha-Bhubaneswar-Cuttack",
    gps: {
      lat: Number(incident.lat.toFixed(6)),
      lon: Number(incident.lon.toFixed(6)),
      precisionMeters: 1.1,
    },
    crashProfile: {
      vehicleClass: VEHICLE_CLASS_LABELS[incident.triage.vehicleClass] ?? "Unknown",
      helmetWorn: incident.triage.helmetWorn,
      victimCount: incident.triage.victimCount,
      entrapmentReported: incident.triage.entrapped,
      injurySeverityClass,
      telemetrySource: isManual ? "HUMAN_MANUAL" : "IMU_SENSOR",
    },
    dispatchMetadata: {
      ais125AmbulanceClass: incident.ambulanceType ?? "TYPE_D_ALS",
      ingestChannel: incident.ingestChannel ?? incident.source,
      receivingHospitalId: hospital?.id ?? incident.assignedHospitalId ?? null,
      receivingHospitalName: hospital?.name ?? incident.assignedHospitalName ?? null,
      receivingHospitalTpl: hospital?.tplScore ?? null,
      transferType: incident.transferType ?? "PRIMARY",
    },
    pmRahatTracking: {
      empanelled: hospital?.pmRahatEmpaneled ?? false,
      admissionWindowHours: 24,
      policeConfirmationWindowHours: determinePmRahatWindowHours(incident),
      policeConfirmationStatus: incident.edarPoliceConfirmedAt
        ? "CONFIRMED"
        : "PENDING",
      tms2TreatmentId: buildTms2TreatmentId(incident),
      coverageCapInr: 150000,
    },
    statutoryCompliance: {
      goodSamaritanLaw: "Motor Vehicles Act Section 134A (G.S.R. 594(E))",
      reporterSaltedHash: incident.reporterHashHex,
      rahVeerOptIn: incident.rahVeerOptIn,
      piiEmbedded: false,
      dpdpLegalBasis: "DPDP Act 2023 Section 7(f) - Medical Emergency",
      sec8Safeguards: "Zero-PII Broadcast, TLS 1.3, Purpose-Limited Retention",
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
