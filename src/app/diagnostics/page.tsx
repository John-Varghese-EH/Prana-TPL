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
import { FailureModesPanel } from "@/components/diagnostics/FailureModesPanel";
import { LiveTestRunner } from "@/components/diagnostics/LiveTestRunner";
import { SovereignArchitecturePanel } from "@/components/diagnostics/SovereignArchitecturePanel";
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
import { useEnvConditions } from "@/lib/routing/envContext";
import type { TriagePayload } from "@/lib/types/domain";

const BIT_FIELDS = [
  { bytes: "Byte 0", start: 0, end: 0, field: "Protocol Version", desc: "0x01 (uint8)" },
  { bytes: "Bytes 1-4", start: 1, end: 4, field: "Incident ID", desc: "uint32 big-endian" },
  { bytes: "Bytes 5-8", start: 5, end: 8, field: "Latitude", desc: "int32 (lat * 1e7)" },
  { bytes: "Bytes 9-12", start: 9, end: 12, field: "Longitude", desc: "int32 (lon * 1e7)" },
  { bytes: "Bytes 13-16", start: 13, end: 16, field: "UTC Timestamp", desc: "uint32 Unix seconds" },
  { bytes: "Byte 17", start: 17, end: 17, field: "Peak Impact G", desc: "uint8 (0.1g units)" },
  { bytes: "Byte 18", start: 18, end: 18, field: "Delta-V", desc: "uint8 (km/h)" },
  { bytes: "Byte 19", start: 19, end: 19, field: "Sustained Tilt", desc: "uint8 (0-180 deg)" },
  { bytes: "Byte 20", start: 20, end: 20, field: "Confidence", desc: "uint8 (255 = human)" },
  { bytes: "Bytes 21-22", start: 21, end: 22, field: "Triage Bitmask", desc: "uint16 clinical flags" },
  { bytes: "Bytes 23-27", start: 23, end: 27, field: "Reporter Hash", desc: "5-byte salted digest" },
  { bytes: "Byte 28", start: 28, end: 28, field: "Flags", desc: "Bit 0: Rah-Veer opt-in" },
  { bytes: "Bytes 29-30", start: 29, end: 30, field: "CRC-16/CCITT-FALSE", desc: "uint16 over bytes 0-28" },
] as const;

function fieldForByte(idx: number) {
  return BIT_FIELDS.find((f) => idx >= f.start && idx <= f.end) ?? null;
}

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
  const { environment } = useEnvConditions();
  const baselineSms = useMemo(
    () =>
      encodePranaSms({
        incidentId: 0x0160a4f2,
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        peakImpactG10: null,
        deltaVKmh: null,
        tiltDeg: null,
        classifierConfidence: 255,
        triage: SCENARIOS[0]!.triage,
        reporterHashBytes: deriveCompactReporterHash("diagnostics-baseline"),
        rahVeerOptIn: true,
      }),
    []
  );

  const [testPacket, setTestPacket] = useState(baselineSms);
  const [hoveredField, setHoveredField] = useState<string | null>(null);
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
      setWebhookResult({
        status: 0,
        ok: false,
        error: "Network error reaching /api/sms/webhook",
      });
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
        environment
      ),
    }));
  }, [environment]);

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-5 md:pb-8">
        {/* Header */}
        <div className="border-b border-[#27272A] pb-4">
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#71717A]">
            <Cpu className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            Codec Integrity & Routing Verification Suite
          </div>
          <h1 className="mt-1 text-lg font-semibold tracking-tight text-[#FAFAFA]">
            Engineering Diagnostics
          </h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Live inspection of the 31-byte binary SMS frame, CRC-16/CCITT-FALSE
            rejection behavior, and NH-16 Rain + Night routing matrix.
          </p>
        </div>

        {/* Unified 4-Column Top Metric Bar (2x2 on mobile) */}
        <LiveTestRunner />

        <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#27272A] lg:overflow-hidden lg:rounded-lg lg:border lg:border-[#27272A] lg:bg-[#111113]">
          <div className="rounded-xl border border-[#27272A] bg-[#111113] px-4 py-3.5 lg:rounded-none lg:border-0 lg:bg-transparent">
            <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              SMS Frame Budget
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold tabular-nums text-[#FAFAFA]">
              31B / 51 chars
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              109 chars free (GSM-7)
            </div>
          </div>
          <div className="rounded-xl border border-[#27272A] bg-[#111113] px-4 py-3.5 lg:rounded-none lg:border-0 lg:bg-transparent">
            <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Integrity Check
            </div>
            <div className="font-mono-data mt-1 flex items-center gap-2 text-base font-semibold tabular-nums text-[#FAFAFA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              CRC-16/CCITT
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              Poly 0x1021, init 0xFFFF
            </div>
          </div>
          <div className="rounded-xl border border-[#27272A] bg-[#111113] px-4 py-3.5 lg:rounded-none lg:border-0 lg:bg-transparent">
            <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Privacy Basis
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold tabular-nums text-[#FAFAFA]">
              0 PII Stored
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              DPDP Act Sec 7(f)
            </div>
          </div>
          <div className="rounded-xl border border-[#27272A] bg-[#111113] px-4 py-3.5 lg:rounded-none lg:border-0 lg:bg-transparent">
            <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Offline Routing
            </div>
            <div className="font-mono-data mt-1 text-base font-semibold tabular-nums text-[#FAFAFA]">
              15-pt Bezier
            </div>
            <div className="mt-0.5 text-[11px] text-[#52525B]">
              Haversine x1.28 fallback
            </div>
          </div>
        </section>

        {/* 1. Interactive 31-Byte SMS & CRC-16 Inspector */}
        <section className="overflow-hidden rounded-lg border border-[#27272A] bg-[#111113]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] px-4 py-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
                31-Byte SMS Bit-Field Inspector
              </h2>
              <p className="mt-0.5 text-[11px] text-[#71717A]">
                Hover any hex byte or table row to cross-highlight field offsets.
              </p>
            </div>

            {/* Unified 32px Toolbar */}
            <div className="inline-flex h-8 items-center divide-x divide-[#27272A] overflow-hidden rounded-md border border-[#27272A] bg-[#18181B]">
              <button
                type="button"
                onClick={flipCharacter}
                className="inline-flex h-full items-center gap-1.5 px-3 text-[11px] font-medium text-[#EF4444] transition-colors hover:bg-[#27272A]"
              >
                <ShieldAlert className="h-3 w-3" strokeWidth={1.75} />
                Flip 1 Char
              </button>
              <button
                type="button"
                onClick={testSmsWebhook}
                disabled={webhookLoading}
                className="inline-flex h-full items-center px-3 text-[11px] font-medium text-[#FAFAFA] transition-colors hover:bg-[#27272A] disabled:opacity-50"
              >
                {webhookLoading ? "Testing..." : "Test POST"}
              </button>
              <button
                type="button"
                onClick={() => setTestPacket(baselineSms)}
                className="inline-flex h-full items-center gap-1.5 px-3 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:bg-[#27272A] hover:text-[#FAFAFA]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-3 p-4">
            {/* Base64 Input + Compact Inline Status Badge */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={testPacket}
                onChange={(e) => setTestPacket(e.target.value)}
                aria-label="Test PRANA1 SMS packet"
                className="font-mono-data h-9 flex-1 rounded-md border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] focus:border-[#FAFAFA] focus:outline-none"
              />
              <div
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 font-mono-data text-[11px] font-semibold ${
                  decodeState.ok
                    ? "border-[#27272A] bg-[#18181B] text-[#10B981]"
                    : "border-[#EF4444]/50 bg-[#18181B] text-[#EF4444]"
                }`}
              >
                {decodeState.ok ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>VALID · {decodeState.decoded.crcHex}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>
                      {decodeState.isChecksum ? "CRC MISMATCH" : "INVALID"}
                    </span>
                  </>
                )}
              </div>
            </div>

            {!decodeState.ok && (
              <div className="rounded-md border border-[#EF4444]/40 bg-[#18181B] px-3 py-2 font-mono-data text-[11px] text-[#EF4444]">
                {decodeState.isChecksum ? "ChecksumMismatchError" : "SmsProtocolError"}:{" "}
                {decodeState.message}
              </div>
            )}

            {webhookResult && (
              <div
                className={`rounded-md border px-3 py-2 font-mono-data text-[11px] ${
                  webhookResult.ok
                    ? "border-[#27272A] bg-[#09090B] text-[#10B981]"
                    : "border-[#EF4444]/40 bg-[#09090B] text-[#EF4444]"
                }`}
              >
                HTTP {webhookResult.status} |{" "}
                {webhookResult.ok
                  ? `VERIFIED ${webhookResult.incidentId} | CRC ${webhookResult.crcHex} | senderStored=${String(webhookResult.senderStored)}`
                  : webhookResult.error || "Webhook rejected"}
              </div>
            )}

            {/* 31-Byte Interactive Hex Grid */}
            {decodeState.ok && (
              <div>
                <div className="mb-1.5 flex items-center justify-between font-mono-data text-[10px] text-[#52525B]">
                  <span>HEX FRAME (31 BYTES)</span>
                  <span>
                    {hoveredField
                      ? hoveredField
                      : `Bitmask ${decodeState.decoded.bitmaskHex} · CRC ${decodeState.decoded.crcHex}`}
                  </span>
                </div>
                <div className="grid grid-cols-8 gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] p-2.5 sm:flex sm:flex-wrap sm:gap-1">
                  {decodeState.decoded.bytes.map((b, idx) => {
                    const field = fieldForByte(idx);
                    const isHovered = field !== null && hoveredField === field.bytes;
                    const isCrc = idx >= 29;
                    const isBitmask = idx >= 21 && idx <= 22;
                    const isUnmeasuredKinematics =
                      idx >= 17 && idx <= 19 && b === 0xff;
                    const byteTitle = isUnmeasuredKinematics
                      ? `Byte ${idx}: N/A (Manual Bystander Entry - No IMU)`
                      : `Byte ${idx}: ${field?.field ?? "Data"}`;
                    return (
                      <span
                        key={idx}
                        onMouseEnter={() =>
                          setHoveredField(
                            isUnmeasuredKinematics
                              ? "N/A (Manual Bystander Entry - No IMU)"
                              : field?.bytes ?? null
                          )
                        }
                        onMouseLeave={() => setHoveredField(null)}
                        title={byteTitle}
                        className={`cursor-default rounded-[4px] border px-1 py-1 text-center font-mono-data text-[10.5px] tabular-nums transition-colors sm:px-1.5 ${
                          isHovered
                            ? "border-[#FAFAFA] bg-[#FAFAFA] font-semibold text-[#09090B]"
                            : isCrc
                            ? "border-[#10B981]/40 bg-[#18181B] font-semibold text-[#10B981]"
                            : isBitmask
                            ? "border-[#3B82F6]/40 bg-[#18181B] font-semibold text-[#93C5FD]"
                            : "border-[#27272A] bg-[#111113] text-[#A1A1AA] hover:border-[#3F3F46]"
                        }`}
                      >
                        {b.toString(16).toUpperCase().padStart(2, "0")}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Offset Table */}
          <div className="overflow-x-auto border-t border-[#27272A]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#27272A] bg-[#09090B] font-mono-data text-[10px] uppercase tracking-[0.06em] text-[#52525B]">
                <tr>
                  <th className="px-4 py-2 font-medium">Offset</th>
                  <th className="px-4 py-2 font-medium">Field</th>
                  <th className="px-4 py-2 font-medium">Encoding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {BIT_FIELDS.map((row) => {
                  const active = hoveredField === row.bytes;
                  return (
                    <tr
                      key={row.bytes}
                      onMouseEnter={() => setHoveredField(row.bytes)}
                      onMouseLeave={() => setHoveredField(null)}
                      className={`transition-colors ${
                        active ? "bg-[#18181B]" : "hover:bg-[#18181B]/60"
                      }`}
                    >
                      <td
                        className={`font-mono-data px-4 py-2 tabular-nums ${
                          active ? "font-semibold text-[#FAFAFA]" : "text-[#A1A1AA]"
                        }`}
                      >
                        {row.bytes}
                      </td>
                      <td
                        className={`px-4 py-2 font-medium ${
                          active ? "text-[#FAFAFA]" : "text-[#D4D4D8]"
                        }`}
                      >
                        {row.field}
                      </td>
                      <td className="font-mono-data px-4 py-2 text-[#71717A]">
                        {row.desc}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Automated 3-Scenario NH-16 Routing Matrix */}
        <section className="overflow-hidden rounded-lg border border-[#27272A] bg-[#111113]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
                Automated 3-Scenario NH-16 Routing Matrix
              </h2>
              <p className="mt-0.5 text-[11px] text-[#71717A]">
                Evaluated from Khordha Bypass Pin (20.1720, 85.6890) under Monsoon
                Rain + Night.
              </p>
            </div>
            <span className="font-mono-data rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-[10px] text-[#A1A1AA]">
              α_weather 1.35 · α_night 1.15
            </span>
          </div>

          {/* Mobile Stacked Scenario Cards */}
          <div className="divide-y divide-[#27272A] md:hidden">
            {matrix.map(({ id, label, result }) => (
              <div key={id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-[#FAFAFA]">{label}</div>
                  <span className="shrink-0 rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 font-mono-data text-[10px] font-medium text-[#D4D4D8]">
                    {result.ambulanceType === "TYPE_D_ALS"
                      ? "TYPE D"
                      : "TYPE C"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-2.5">
                    <div className="text-[9px] uppercase tracking-[0.06em] text-[#71717A]">
                      Naive Nearest
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#D4D4D8]">
                      {result.naiveNearest.hospital.shortName}
                    </div>
                    <div className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
                      {result.naiveNearest.tDefMin.toFixed(1)}m ·{" "}
                      {(result.naiveNearest.survivalScore * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-2.5">
                    <div className="text-[9px] uppercase tracking-[0.06em] text-[#71717A]">
                      PranaTPL Optimal
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[#FAFAFA]">
                      {result.optimal.hospital.shortName}
                    </div>
                    <div className="font-mono-data text-[10px] tabular-nums text-[#A1A1AA]">
                      {result.optimal.tDefMin.toFixed(1)}m ·{" "}
                      {(result.optimal.survivalScore * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[#27272A] pt-2 font-mono-data text-xs font-semibold tabular-nums">
                  <span className="text-[#10B981]">
                    {result.minutesSaved >= 0 ? "+" : ""}
                    {result.minutesSaved.toFixed(1)}m saved
                  </span>
                  <span className="text-[#FAFAFA]">
                    {result.survivalGainRatio.toFixed(2)}x odds (est.)
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Matrix Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#27272A] bg-[#09090B] font-mono-data text-[10px] uppercase tracking-[0.06em] text-[#52525B]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Scenario</th>
                  <th className="px-4 py-2.5 font-medium">AIS-125</th>
                  <th className="px-4 py-2.5 font-medium">Naive Nearest</th>
                  <th className="px-4 py-2.5 font-medium">PranaTPL Optimal</th>
                  <th className="px-4 py-2.5 text-right font-medium">Time Saved</th>
                  <th className="px-4 py-2.5 text-right font-medium">Modeled Odds</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {matrix.map(({ id, label, result }) => (
                  <tr key={id} className="hover:bg-[#18181B]/50">
                    <td className="px-4 py-3.5 font-medium text-[#FAFAFA]">
                      {label}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono-data rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 text-[10px] font-medium text-[#D4D4D8]">
                        {result.ambulanceType === "TYPE_D_ALS"
                          ? "TYPE D (ALS)"
                          : "TYPE C (BLS)"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#D4D4D8]">
                        {result.naiveNearest.hospital.shortName}
                      </div>
                      <div className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
                        T_def {result.naiveNearest.tDefMin.toFixed(1)}m · Idx{" "}
                        {(result.naiveNearest.survivalScore * 100).toFixed(1)}%
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#FAFAFA]">
                        {result.optimal.hospital.shortName}
                      </div>
                      <div className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
                        T_def {result.optimal.tDefMin.toFixed(1)}m · Idx{" "}
                        {(result.optimal.survivalScore * 100).toFixed(1)}%
                      </div>
                    </td>
                    <td className="font-mono-data px-4 py-3.5 text-right font-semibold tabular-nums text-[#10B981]">
                      {result.minutesSaved >= 0 ? "+" : ""}
                      {result.minutesSaved.toFixed(1)}m
                    </td>
                    <td className="font-mono-data px-4 py-3.5 text-right font-semibold tabular-nums text-[#FAFAFA]">
                      {result.survivalGainRatio.toFixed(2)}x
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <FailureModesPanel />
        <SovereignArchitecturePanel />
      </main>
    </div>
  );
}
