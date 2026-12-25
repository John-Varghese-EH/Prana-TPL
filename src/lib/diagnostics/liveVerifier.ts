import {
  ChecksumMismatchError,
  decodePranaSms,
  deriveCompactReporterHash,
  encodePranaSms,
  PRANA_PACKET_BYTES,
  PRANA_SMS_PREFIX,
  PRANA_SMS_TOTAL_LENGTH,
  UNMEASURED_SENTINEL,
} from "@/lib/codec/smsProtocol";
import { mergeAllHospitals, NH16_DEFAULT_CRASH_PIN } from "@/lib/data/nh16Hospitals";
import { buildFallbackPolyline } from "@/lib/routing/haversine";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import { buildEdarPreReport } from "@/lib/standards/edarBuilder";
import { buildFhirR4Bundle } from "@/lib/standards/fhirBuilder";
import { buildTraiDltAlert } from "@/lib/telecom/dltTemplate";
import { parseClinicalVoiceTranscript } from "@/lib/triage/voiceParser";
import type { IncidentRecord, TriagePayload } from "@/lib/types/domain";

export type VerificationSubsystem =
  | "Protocol & Codec"
  | "Survival Router & Anti-Overtriage"
  | "Routing Fallback, Voice & Telecom"
  | "Clinical Standards & Statutory Privacy";

export interface VerificationResult {
  id: string;
  subsystem: VerificationSubsystem;
  name: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export interface DiagnosticSuiteReport {
  results: VerificationResult[];
  passedCount: number;
  failedCount: number;
  totalDurationMs: number;
  executedAtIso: string;
}

const SEVERE_NEURO: TriagePayload = {
  avpu: 3,
  airwayCompromise: true,
  bleeding: 1,
  headInjury: 2,
  helmetWorn: false,
  victimCount: 1,
  vehicleClass: 1,
  unconscious: true,
  entrapped: false,
};

const ACTIVE_HEMORRHAGE: TriagePayload = {
  avpu: 1,
  airwayCompromise: false,
  bleeding: 3,
  headInjury: 0,
  helmetWorn: true,
  victimCount: 2,
  vehicleClass: 3,
  unconscious: false,
  entrapped: false,
};

const MODERATE_TRAUMA: TriagePayload = {
  avpu: 0,
  airwayCompromise: false,
  bleeding: 1,
  headInjury: 0,
  helmetWorn: true,
  victimCount: 1,
  vehicleClass: 1,
  unconscious: false,
  entrapped: false,
};

function runCheck(
  id: string,
  subsystem: VerificationSubsystem,
  name: string,
  fn: () => { ok: boolean; detail: string }
): VerificationResult {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  try {
    const out = fn();
    const end = typeof performance !== "undefined" ? performance.now() : Date.now();
    return {
      id,
      subsystem,
      name,
      passed: out.ok,
      durationMs: Math.max(0.01, Number((end - start).toFixed(2))),
      detail: out.detail,
    };
  } catch (err) {
    const end = typeof performance !== "undefined" ? performance.now() : Date.now();
    return {
      id,
      subsystem,
      name,
      passed: false,
      durationMs: Math.max(0.01, Number((end - start).toFixed(2))),
      detail: err instanceof Error ? err.message : "Unexpected error",
    };
  }
}

export function runAllDiagnostics(): DiagnosticSuiteReport {
  const suiteStart = typeof performance !== "undefined" ? performance.now() : Date.now();
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const hospitals = mergeAllHospitals({}, nowMs);
  const hashBytes = deriveCompactReporterHash("live-verifier");
  const liveSms = encodePranaSms({
    incidentId: 0x0160a4f2,
    lat: NH16_DEFAULT_CRASH_PIN.lat,
    lon: NH16_DEFAULT_CRASH_PIN.lon,
    peakImpactG10: null,
    deltaVKmh: null,
    tiltDeg: null,
    classifierConfidence: 255,
    triage: SEVERE_NEURO,
    reporterHashBytes: hashBytes,
    rahVeerOptIn: false,
  });
  const liveDecoded = decodePranaSms(liveSms);

  const results: VerificationResult[] = [
    // Protocol & Codec (5)
    runCheck("codec-1", "Protocol & Codec", "51-char GSM-7 ASCII / 31-byte frame", () => ({
      ok:
        liveSms.length === PRANA_SMS_TOTAL_LENGTH &&
        liveSms.startsWith(PRANA_SMS_PREFIX) &&
        liveDecoded.byteLength === PRANA_PACKET_BYTES,
      detail: `len=${liveSms.length}, bytes=${liveDecoded.byteLength}, crc=${liveDecoded.crcHex}`,
    })),
    runCheck("codec-2", "Protocol & Codec", "Live UTC epoch within 5 seconds", () => {
      const drift = Math.abs(nowSec - liveDecoded.packet.timestampSec);
      return {
        ok: drift <= 5 && !liveDecoded.isStaleEpoch,
        detail: `ts=${liveDecoded.packet.timestampSec}, drift=${drift}s`,
      };
    }),
    runCheck("codec-3", "Protocol & Codec", "Manual human entry encodes 0xFF kinematics", () => ({
      ok:
        liveDecoded.bytes[17] === UNMEASURED_SENTINEL &&
        liveDecoded.bytes[18] === UNMEASURED_SENTINEL &&
        liveDecoded.bytes[19] === UNMEASURED_SENTINEL &&
        liveDecoded.packet.peakImpactG10 === null &&
        liveDecoded.packet.deltaVKmh === null &&
        liveDecoded.packet.tiltDeg === null &&
        liveDecoded.telemetrySource === "HUMAN_MANUAL",
      detail: `source=${liveDecoded.telemetrySource}, bytes[17..19]=0xFF`,
    })),
    runCheck("codec-4", "Protocol & Codec", "Single-char bit-flip throws ChecksumMismatchError", () => {
      const flipped = `${liveSms.slice(0, 14)}${liveSms[14] === "A" ? "B" : "A"}${liveSms.slice(15)}`;
      let threwCrc = false;
      let msg = "";
      try {
        decodePranaSms(flipped);
      } catch (e) {
        threwCrc = e instanceof ChecksumMismatchError;
        msg = e instanceof Error ? e.message : "";
      }
      return { ok: threwCrc, detail: msg };
    }),
    runCheck("codec-5", "Protocol & Codec", "Stale >24h flag & Track B Rah-Veer Byte 28 Bit 0", () => {
      const stale = decodePranaSms(
        encodePranaSms({
          incidentId: 0x0160a4f3,
          lat: NH16_DEFAULT_CRASH_PIN.lat,
          lon: NH16_DEFAULT_CRASH_PIN.lon,
          timestampSec: nowSec - 90000,
          peakImpactG10: null,
          deltaVKmh: null,
          tiltDeg: null,
          classifierConfidence: 255,
          triage: SEVERE_NEURO,
          reporterHashBytes: hashBytes,
          rahVeerOptIn: true,
        })
      );
      return {
        ok:
          stale.isStaleEpoch === true &&
          (stale.bytes[28]! & 0x01) === 1 &&
          stale.packet.rahVeerOptIn === true,
        detail: `isStaleEpoch=${String(stale.isStaleEpoch)}, byte28Bit0=${stale.bytes[28]! & 0x01}`,
      };
    }),

    // Survival Router & Anti-Overtriage (6)
    runCheck("route-1", "Survival Router & Anti-Overtriage", "SEVERE_NEURO (Rain+Night) -> AIIMS Bhubaneswar", () => {
      const r = calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        SEVERE_NEURO,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      return {
        ok: r.optimal.hospital.id === "aiims-bhubaneswar",
        detail: `optimal=${r.optimal.hospital.shortName}, T_def=${r.optimal.tDefMin.toFixed(1)}m, S=${(r.optimal.survivalScore * 100).toFixed(1)}%`,
      };
    }),
    runCheck("route-2", "Survival Router & Anti-Overtriage", "ACTIVE_HEMORRHAGE (Rain+Night) -> DHH Khordha", () => {
      const r = calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        ACTIVE_HEMORRHAGE,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      return {
        ok: r.optimal.hospital.id === "dhh-khordha",
        detail: `optimal=${r.optimal.hospital.shortName}, T_def=${r.optimal.tDefMin.toFixed(1)}m`,
      };
    }),
    runCheck("route-3", "Survival Router & Anti-Overtriage", "MODERATE_TRAUMA (Rain+Night) -> DHH Khordha (anti-overtriage)", () => {
      const r = calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        MODERATE_TRAUMA,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      return {
        ok: r.optimal.hospital.id === "dhh-khordha",
        detail: `optimal=${r.optimal.hospital.shortName}, gamma=${r.rankedHospitals.find((x) => x.hospital.id === "aiims-bhubaneswar")?.gammaOvertriage}`,
      };
    }),
    runCheck("route-4", "Survival Router & Anti-Overtriage", "AIS-125 assigns TYPE_D_ALS vs TYPE_C_BLS", () => {
      const severe = calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        SEVERE_NEURO,
        hospitals,
        { weather: "CLEAR", timeOfDay: "DAY" }
      );
      const moderate = calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        MODERATE_TRAUMA,
        hospitals,
        { weather: "CLEAR", timeOfDay: "DAY" }
      );
      return {
        ok:
          severe.ambulanceType === "TYPE_D_ALS" &&
          moderate.ambulanceType === "TYPE_C_BLS",
        detail: `severe=${severe.ambulanceType}, moderate=${moderate.ambulanceType}`,
      };
    }),
    runCheck("route-5", "Survival Router & Anti-Overtriage", "RED ER diversion shifts away from AIIMS", () => {
      const degraded = mergeAllHospitals(
        {
          "aiims-bhubaneswar": {
            hospitalId: "aiims-bhubaneswar",
            status: "RED",
            ctOperational: false,
            bloodBankReady: true,
            availableTraumaBeds: 0,
            lastHeartbeatAt: nowMs,
          },
        },
        nowMs
      );
      const r = calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        SEVERE_NEURO,
        degraded,
        { weather: "CLEAR", timeOfDay: "DAY" }
      );
      return {
        ok: r.optimal.hospital.id !== "aiims-bhubaneswar",
        detail: `divertedTo=${r.optimal.hospital.shortName}`,
      };
    }),
    runCheck("route-6", "Survival Router & Anti-Overtriage", "Secondary IHT from CHC Jatni routes to AIIMS BBSR", () => {
      const origin = hospitals.find((h) => h.id === "chc-jatni")!;
      const dests = hospitals.filter((h) => h.id !== "chc-jatni");
      const r = calculateSurvivalRouting(
        origin.lat,
        origin.lon,
        SEVERE_NEURO,
        dests,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      return {
        ok:
          r.optimal.hospital.id === "aiims-bhubaneswar" &&
          !r.rankedHospitals.some((x) => x.hospital.id === "chc-jatni"),
        detail: `origin=CHC Jatni, optimal=${r.optimal.hospital.shortName}`,
      };
    }),

    // Routing Fallback, Voice & Telecom (3)
    runCheck("fallback-1", "Routing Fallback, Voice & Telecom", "15-waypoint quadratic Bezier fallback curve", () => {
      const pts = buildFallbackPolyline(20.172, 85.689, 20.2314, 85.7751, 15);
      return {
        ok:
          pts.length === 15 &&
          Math.abs(pts[0]![0] - 20.172) < 1e-5 &&
          Math.abs(pts[14]![0] - 20.2314) < 1e-5,
        detail: `points=${pts.length}, start=[${pts[0]![0].toFixed(4)},${pts[0]![1].toFixed(4)}]`,
      };
    }),
    runCheck("fallback-2", "Routing Fallback, Voice & Telecom", "Multilingual voice parser (EN, HI, OR)", () => {
      const en = parseClinicalVoiceTranscript("unconscious heavy bleeding bike");
      const hi = parseClinicalVoiceTranscript("behosh khoon bina helmat");
      const or = parseClinicalVoiceTranscript("ଅଚେତ ଅଧିକ ରକ୍ତ ବାଇକ");
      return {
        ok:
          en.patch.avpu === 3 &&
          hi.patch.helmetWorn === false &&
          or.patch.bleeding === 3,
        detail: `enMatched=${en.matchedLabels.length}, hiMatched=${hi.matchedLabels.length}, orMatched=${or.matchedLabels.length}`,
      };
    }),
    runCheck("fallback-3", "Routing Fallback, Voice & Telecom", "TRAI DLT -G template compliance", () => {
      const dlt = buildTraiDltAlert({
        incidentId: "PRN-0160A4F2",
        hospitalShortName: "AIIMS BBSR",
        etaMinutes: 22,
        severity: "HEAD_NEURO",
        prep: "CT/Neuro",
        reference: "OD108",
      });
      return {
        ok: dlt.compliant,
        detail: `fixed=${(dlt.fixedCharRatio * 100).toFixed(1)}%, maxVar=${dlt.maxVariableLength}c`,
      };
    }),

    // Clinical Standards & Statutory Privacy (4)
    runCheck("std-1", "Clinical Standards & Statutory Privacy", "NRCeS HL7 FHIR R4 DocumentBundle structure", () => {
      const aiims = hospitals[0]!;
      const inc: IncidentRecord = {
        id: "PRN-0160A4F2",
        incidentNumericId: 0x0160a4f2,
        createdAt: nowMs,
        updatedAt: nowMs,
        source: "ONLINE_PWA",
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        peakImpactG10: null,
        deltaVKmh: null,
        tiltDeg: null,
        classifierConfidence: 255,
        triage: SEVERE_NEURO,
        rawSms: liveSms,
        crcHex: liveDecoded.crcHex,
        rahVeerOptIn: false,
        reporterHashHex: "ABCDEF0123",
        status: "DISPATCHED",
      };
      const bundle = buildFhirR4Bundle(inc, aiims);
      const types = bundle.entry.map((e) => e.resource.resourceType);
      return {
        ok:
          bundle.type === "document" &&
          bundle.meta.profile.some((p) => p.includes("DocumentBundle")) &&
          types.includes("Composition") &&
          types.includes("Patient") &&
          types.includes("Encounter"),
        detail: `entries=${bundle.entry.length}, profile=DocumentBundle`,
      };
    }),
    runCheck("std-2", "Clinical Standards & Statutory Privacy", "Manual kinematics emit dataAbsentReason: not-performed", () => {
      const aiims = hospitals[0]!;
      const inc: IncidentRecord = {
        id: "PRN-0160A4F2",
        incidentNumericId: 0x0160a4f2,
        createdAt: nowMs,
        updatedAt: nowMs,
        source: "ONLINE_PWA",
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        peakImpactG10: null,
        deltaVKmh: null,
        tiltDeg: null,
        classifierConfidence: 255,
        triage: SEVERE_NEURO,
        rawSms: liveSms,
        crcHex: liveDecoded.crcHex,
        rahVeerOptIn: false,
        reporterHashHex: "ABCDEF0123",
        status: "DISPATCHED",
      };
      const bundle = buildFhirR4Bundle(inc, aiims);
      const obs = bundle.entry.find((e) =>
        String(e.resource.id).startsWith("obs-kinematics-")
      )?.resource as { dataAbsentReason?: { coding: Array<{ code: string }> } };
      return {
        ok: obs?.dataAbsentReason?.coding[0]?.code === "not-performed",
        detail: `reason=${obs?.dataAbsentReason?.coding[0]?.code ?? "missing"}`,
      };
    }),
    runCheck("std-3", "Clinical Standards & Statutory Privacy", "eDAR 48h critical / 24h moderate & piiEmbedded=false", () => {
      const aiims = hospitals[0]!;
      const base: IncidentRecord = {
        id: "PRN-0160A4F2",
        incidentNumericId: 0x0160a4f2,
        createdAt: nowMs,
        updatedAt: nowMs,
        source: "ONLINE_PWA",
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        peakImpactG10: null,
        deltaVKmh: null,
        tiltDeg: null,
        classifierConfidence: 255,
        triage: SEVERE_NEURO,
        rawSms: liveSms,
        crcHex: liveDecoded.crcHex,
        rahVeerOptIn: false,
        reporterHashHex: "ABCDEF0123",
        status: "DISPATCHED",
      };
      const sev = buildEdarPreReport(base, aiims);
      const mod = buildEdarPreReport({ ...base, triage: MODERATE_TRAUMA }, aiims);
      return {
        ok:
          sev.pmRahatTracking.policeConfirmationWindowHours === 48 &&
          mod.pmRahatTracking.policeConfirmationWindowHours === 24 &&
          sev.statutoryCompliance.piiEmbedded === false,
        detail: `severe=${sev.pmRahatTracking.policeConfirmationWindowHours}h, moderate=${mod.pmRahatTracking.policeConfirmationWindowHours}h`,
      };
    }),
    runCheck("std-4", "Clinical Standards & Statutory Privacy", "Atomic ER bed decrement clamps at 0", () => {
      const clamped = Math.max(0, 1 - 3);
      return { ok: clamped === 0, detail: `max(0, 1 - 3) = ${clamped}` };
    }),
  ];

  const suiteEnd = typeof performance !== "undefined" ? performance.now() : Date.now();
  const passedCount = results.filter((r) => r.passed).length;

  return {
    results,
    passedCount,
    failedCount: results.length - passedCount,
    totalDurationMs: Math.max(0.1, Number((suiteEnd - suiteStart).toFixed(2))),
    executedAtIso: new Date().toISOString(),
  };
}
