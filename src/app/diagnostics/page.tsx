"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import {
  ChecksumMismatchError,
  decodePranaSms,
  deriveCompactReporterHash,
  encodePranaSms,
} from "@/lib/codec/smsProtocol";
import {
  mergeAllHospitals,
  NH16_DEFAULT_CRASH_PIN,
} from "@/lib/data/nh16Hospitals";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import type { TriagePayload } from "@/lib/types/domain";

const BIT_FIELDS = [
  { bytes: "Byte 0", field: "Protocol Version", desc: "0x01 (uint8)" },
  { bytes: "Bytes 1-4", field: "Incident ID", desc: "uint32 big-endian" },
  { bytes: "Bytes 5-8", field: "Latitude", desc: "int32 (lat * 1e7)" },
  { bytes: "Bytes 9-12", field: "Longitude", desc: "int32 (lon * 1e7)" },
  { bytes: "Bytes 13-16", field: "UTC Timestamp", desc: "uint32 Unix seconds" },
  { bytes: "Byte 17", field: "Peak Impact G", desc: "uint8 (0.1g units)" },
  { bytes: "Byte 18", field: "Delta-V", desc: "uint8 (km/h)" },
  { bytes: "Byte 19", field: "Sustained Tilt", desc: "uint8 (0-180 deg)" },
  { bytes: "Byte 20", field: "Confidence", desc: "uint8 (255 = human)" },
  { bytes: "Bytes 21-22", field: "Triage Bitmask", desc: "uint16 clinical flags" },
  { bytes: "Bytes 23-27", field: "Reporter Hash", desc: "5-byte salted digest" },
  { bytes: "Byte 28", field: "Flags", desc: "Bit 0: Rah-Veer opt-in" },
  { bytes: "Bytes 29-30", field: "CRC-16/CCITT-FALSE", desc: "uint16 over bytes 0-28" },
] as const;

const SCENARIOS: Array<{
  id: string;
  label: string;
  triage: TriagePayload;
}> = [
  {
    id: "head-trauma",
    label: "Severe Head Trauma (Unresponsive, No Helmet)",
    triage: {
      avpu: 3,
      airwayCompromise: true,
      bleeding: 1,
      headInjury: 2,
      helmetWorn: false,
      victimCount: 1,
      vehicleClass: 1,
      unconscious: true,
      entrapped: false,
    },
  },
  {
    id: "hemorrhage",
    label: "Active / Massive Hemorrhage (Severe Bleed)",
    triage: {
      avpu: 1,
      airwayCompromise: false,
      bleeding: 3,
      headInjury: 0,
      helmetWorn: true,
      victimCount: 2,
      vehicleClass: 3,
      unconscious: false,
      entrapped: false,
    },
  },
  {
    id: "moderate",
    label: "Moderate Trauma / Limb Fracture (Alert)",
    triage: {
      avpu: 0,
      airwayCompromise: false,
      bleeding: 1,
      headInjury: 0,
      helmetWorn: true,
      victimCount: 1,
      vehicleClass: 1,
      unconscious: false,
      entrapped: false,
    },
  },
];

export default function DiagnosticsPage() {
  const baselineSms = useMemo(
    () =>
      encodePranaSms({
        incidentId: 0x0160a4f2,
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        timestampSec: 1766658000,
        peakImpactG10: 145,
        deltaVKmh: 64,
        tiltDeg: 76,
        classifierConfidence: 255,
        triage: SCENARIOS[0]!.triage,
        reporterHashBytes: deriveCompactReporterHash("diagnostics-baseline"),
        rahVeerOptIn: true,
      }),
    []
  );

  const [testPacket, setTestPacket] = useState(baselineSms);
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [webhookResult, setWebhookResult] = useState<{
    status: number;
    ok: boolean;
    incidentId?: string;
    crcHex?: string;
    senderStored?: boolean;
    error?: string;
  } | null>(null);

  const testSmsWebhook = async () => {
    setWebhookLoading(true);
    setWebhookResult(null);
    try {
      const res = await fetch("/api/sms/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "sms:received",
          payload: {
            message: `SOS ${testPacket}`,
            phoneNumber: "+91-9000000000",
          },
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        incidentId?: string;
        crcHex?: string;
        senderStored?: boolean;
        error?: string;
      };
      setWebhookResult({ status: res.status, ...data });
    } catch {
      setWebhookResult({ status: 0, ok: false, error: "Network error reaching /api/sms/webhook" });
    } finally {
      setWebhookLoading(false);
    }
  };

  const decodeState = useMemo(() => {
    try {
      const decoded = decodePranaSms(testPacket);
      return { ok: true as const, decoded };
    } catch (err) {
      return {
        ok: false as const,
        isChecksum: err instanceof ChecksumMismatchError,
        message: err instanceof Error ? err.message : "Invalid packet",
      };
    }
  }, [testPacket]);

  const flipCharacter = () => {
    const idx = 14;
    const ch = testPacket[idx] ?? "A";
    const nextCh = ch === "A" ? "B" : "A";
    setTestPacket(`${testPacket.slice(0, idx)}${nextCh}${testPacket.slice(idx + 1)}`);
  };

  const matrix = useMemo(() => {
    const hospitals = mergeAllHospitals({}, Date.now());
    return SCENARIOS.map((sc) => ({
      ...sc,
      result: calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        sc.triage,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      ),
    }));
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B]">
      <TopNav variant="light" />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="border-b border-[#E4E4E7] pb-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52525B]">
            <Cpu className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
            Codec Integrity & Routing Verification Suite
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.025em] text-[#09090B]">
            Engineering Diagnostics
          </h1>
          <p className="mt-0.5 text-xs text-[#52525B]">
            Live inspection of the 31-byte binary SMS frame, CRC-16/CCITT-FALSE
            rejection behavior, and NH-16 Rain + Night routing matrix.
          </p>
        </div>

        {/* 1. Interactive 31-Byte SMS & CRC-16 Corruption Tester */}
        <section className="prana-card-light p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#09090B]">
                31-Byte SMS Bit-Field Inspector & CRC-16 Tester
              </h2>
              <p className="text-xs text-[#52525B]">
                Flip any character in the Base64 payload to confirm instant
                ChecksumMismatchError rejection.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={flipCharacter}
                className="prana-press inline-flex items-center gap-1.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                Flip 1 Char (Corrupt)
              </button>
              <button
                type="button"
                onClick={testSmsWebhook}
                disabled={webhookLoading}
                className="prana-press inline-flex items-center gap-1.5 rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] disabled:opacity-50"
              >
                {webhookLoading ? "Testing..." : "Test POST /api/sms/webhook"}
              </button>
              <button
                type="button"
                onClick={() => setTestPacket(baselineSms)}
                className="prana-press inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Reset Valid
              </button>
            </div>
          </div>

          <input
            type="text"
            value={testPacket}
            onChange={(e) => setTestPacket(e.target.value)}
            aria-label="Test PRANA1 SMS packet"
            className="font-mono-data mt-3 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#09090B] focus:border-[#2563EB] focus:outline-none"
          />

          <div
            className={`mt-3 rounded-xl border p-3 text-xs ${
              decodeState.ok
                ? "border-[#059669]/30 bg-[#ECFDF5] text-[#065F46]"
                : "border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B]"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {decodeState.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
                  <span>
                    VALID PACKET | {decodeState.decoded.byteLength} bytes | CRC-16{" "}
                    {decodeState.decoded.crcHex} | Bitmask{" "}
                    {decodeState.decoded.bitmaskHex}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-[#DC2626]" strokeWidth={1.75} />
                  <span>
                    {decodeState.isChecksum ? "ChecksumMismatchError" : "SmsProtocolError"}:{" "}
                    {decodeState.message}
                  </span>
                </>
              )}
            </div>
          </div>

          {webhookResult && (
            <div
              className={`mt-2.5 rounded-xl border px-3 py-2 font-mono-data text-[11px] ${
                webhookResult.ok
                  ? "border-[#059669]/30 bg-[#ECFDF5] text-[#065F46]"
                  : "border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B]"
              }`}
            >
              HTTP {webhookResult.status} |{" "}
              {webhookResult.ok
                ? `VERIFIED ${webhookResult.incidentId} | CRC ${webhookResult.crcHex} | senderStored=${String(webhookResult.senderStored)}`
                : webhookResult.error || "Webhook rejected"}
            </div>
          )}

          {decodeState.ok && (
            <div className="mt-3 flex flex-wrap gap-1">
              {decodeState.decoded.bytes.map((b, idx) => (
                <span
                  key={idx}
                  title={`Byte ${idx}`}
                  className={`font-mono-data rounded border px-1.5 py-0.5 text-[10px] ${
                    idx >= 29
                      ? "border-[#059669]/35 bg-[#ECFDF5] font-semibold text-[#065F46]"
                      : idx >= 21 && idx <= 22
                      ? "border-[#2563EB]/35 bg-[#EFF6FF] font-semibold text-[#1E3A8A]"
                      : "border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B]"
                  }`}
                >
                  {b.toString(16).toUpperCase().padStart(2, "0")}
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 overflow-x-auto rounded-xl border border-[#E4E4E7]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[10px] uppercase tracking-[0.04em] text-[#52525B]">
                <tr>
                  <th className="px-3 py-2 font-medium">Offset</th>
                  <th className="px-3 py-2 font-medium">Field</th>
                  <th className="px-3 py-2 font-medium">Encoding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5] bg-[#FFFFFF]">
                {BIT_FIELDS.map((row) => (
                  <tr key={row.bytes}>
                    <td className="font-mono-data px-3 py-1.5 font-medium text-[#09090B]">
                      {row.bytes}
                    </td>
                    <td className="px-3 py-1.5 text-[#09090B]">{row.field}</td>
                    <td className="font-mono-data px-3 py-1.5 text-[#52525B]">
                      {row.desc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Automated 3-Scenario NH-16 Routing Matrix (Rain + Night) */}
        <section className="prana-card-light p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#09090B]">
                Automated 3-Scenario NH-16 Routing Matrix
              </h2>
              <p className="text-xs text-[#52525B]">
                Evaluated from NH-16 Khordha Bypass Pin (20.1720, 85.6890) under
                Monsoon Rain (x1.35) + Night (x1.15).
              </p>
            </div>
            <span className="font-mono-data rounded-lg border border-[#2563EB]/25 bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8]">
              alpha_weather = 1.35 | alpha_night = 1.15
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E4E4E7]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[10px] uppercase tracking-[0.04em] text-[#52525B]">
                <tr>
                  <th className="px-3 py-2 font-medium">Scenario</th>
                  <th className="px-3 py-2 font-medium">AIS-125</th>
                  <th className="px-3 py-2 font-medium">Naive Nearest</th>
                  <th className="px-3 py-2 font-medium">PranaTPL Optimal</th>
                  <th className="px-3 py-2 font-medium text-right">Time Saved</th>
                  <th className="px-3 py-2 font-medium text-right">Survival Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5] bg-[#FFFFFF]">
                {matrix.map(({ id, label, result }) => (
                  <tr key={id}>
                    <td className="px-3 py-2.5 font-medium text-[#09090B]">
                      {label}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`font-mono-data rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                          result.ambulanceType === "TYPE_D_ALS"
                            ? "border-[#DC2626]/25 bg-[#FEF2F2] text-[#B91C1C]"
                            : "border-[#059669]/25 bg-[#ECFDF5] text-[#047857]"
                        }`}
                      >
                        {result.ambulanceType === "TYPE_D_ALS"
                          ? "TYPE D (ALS)"
                          : "TYPE C (BLS)"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-[#09090B]">
                        {result.naiveNearest.hospital.shortName}
                      </div>
                      <div className="font-mono-data text-[10px] text-[#B45309]">
                        T_def {result.naiveNearest.tDefMin.toFixed(1)}m | S{" "}
                        {(result.naiveNearest.survivalScore * 100).toFixed(1)}%
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#1D4ED8]">
                        {result.optimal.hospital.shortName}
                      </div>
                      <div className="font-mono-data text-[10px] text-[#52525B]">
                        T_def {result.optimal.tDefMin.toFixed(1)}m | S{" "}
                        {(result.optimal.survivalScore * 100).toFixed(1)}%
                      </div>
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right font-semibold text-[#059669]">
                      {result.minutesSaved >= 0 ? "+" : ""}
                      {result.minutesSaved.toFixed(1)}m
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right font-semibold text-[#09090B]">
                      {result.survivalGainRatio.toFixed(2)}x
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        {/* 3. Verified System Guarantees */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="prana-card-light p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              SMS Frame Budget
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold text-[#09090B]">
              31B / 51 chars
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              109 chars free (GSM-7)
            </div>
          </div>
          <div className="prana-card-light p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              Integrity Check
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold text-[#059669]">
              CRC-16/CCITT
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              Poly 0x1021, init 0xFFFF
            </div>
          </div>
          <div className="prana-card-light p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              Privacy Basis
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold text-[#09090B]">
              0 PII Stored
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              DPDP Act Sec 7(f)
            </div>
          </div>
          <div className="prana-card-light p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              Offline Routing
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold text-[#2563EB]">
              15-pt Bezier
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              Haversine x1.28 fallback
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
