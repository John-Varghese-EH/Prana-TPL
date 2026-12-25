"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Ambulance,
  ArrowUpRight,
  CheckCircle2,
  CloudRain,
  ShieldCheck,
} from "lucide-react";
import { PranaLogo } from "@/components/layout/PranaLogo";
import {
  deriveCompactReporterHash,
  encodePranaSms,
} from "@/lib/codec/smsProtocol";
import {
  mergeAllHospitals,
  NH16_DEFAULT_CRASH_PIN,
} from "@/lib/data/nh16Hospitals";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import type { TriagePayload } from "@/lib/types/domain";

const SCENARIO_PRESETS: Array<{
  key: string;
  label: string;
  summary: string;
  triage: TriagePayload;
}> = [
  {
    key: "head",
    label: "Head Injury",
    summary: "Unresponsive rider, no helmet, suspected severe head injury.",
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
    key: "bleed",
    label: "Heavy Bleed",
    summary: "Alert passenger with massive active bleeding after car impact.",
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
    key: "fracture",
    label: "Fracture",
    summary: "Alert rider with limb fracture, clear airway, minor bleeding.",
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

export function LiveWorkspacePreview() {
  const [scenarioKey, setScenarioKey] = useState("head");
  const [rainNight, setRainNight] = useState(true);
  const scenario =
    SCENARIO_PRESETS.find((s) => s.key === scenarioKey) ?? SCENARIO_PRESETS[0]!;

  const hospitals = useMemo(() => mergeAllHospitals({}, 1766658000000), []);

  const routing = useMemo(
    () =>
      calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        scenario.triage,
        hospitals,
        rainNight
          ? { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
          : { weather: "CLEAR", timeOfDay: "DAY" }
      ),
    [hospitals, rainNight, scenario.triage]
  );

  const sms = useMemo(
    () =>
      encodePranaSms({
        incidentId: 0x0160a4f2,
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        timestampSec: 1766658000,
        peakImpactG10: 140,
        deltaVKmh: 62,
        tiltDeg: 74,
        classifierConfidence: 255,
        triage: scenario.triage,
        reporterHashBytes: deriveCompactReporterHash("landing-preview"),
        rahVeerOptIn: true,
      }),
    [scenario.triage]
  );

  const naivePct = Math.min(
    100,
    Math.max(2, routing.naiveNearest.survivalScore * 100)
  );
  const optimalPct = Math.min(
    100,
    Math.max(2, routing.optimal.survivalScore * 100)
  );

  return (
    <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0E] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_25px_70px_-15px_rgba(0,0,0,0.85)]">
      {/* Window Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <PranaLogo variant="dark" size="sm" showWordmark={false} />
          <span className="text-xs font-semibold text-white">PranaTPL</span>
          <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono-data text-[10px] text-zinc-400">
            Dispatch Preview
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={rainNight}
            aria-label="Toggle rain and night routing multipliers"
            onClick={() => setRainNight((v) => !v)}
            className="inline-flex items-center gap-2 text-[11px] font-medium text-zinc-300 transition-colors hover:text-white"
          >
            <CloudRain className="h-3.5 w-3.5 text-blue-400" strokeWidth={1.75} />
            <span className="hidden sm:inline">Rain + Night</span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                rainNight
                  ? "border-blue-400/50 bg-blue-600"
                  : "border-white/[0.12] bg-white/[0.08]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                  rainNight ? "translate-x-[18px]" : "translate-x-[2px]"
                }`}
              />
            </span>
          </button>

          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-data text-[10px] font-semibold text-emerald-400">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
            51-Char SMS Ready
          </span>
        </div>
      </div>

      {/* Interactive Split Preview */}
      <div className="grid grid-cols-1 divide-y divide-white/[0.08] md:grid-cols-12 md:divide-x md:divide-y-0">
        {/* Left: Scenario & Live Packet */}
        <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-6">
          <div>
            <div
              role="tablist"
              aria-label="Preview crash scenario"
              className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-white/[0.04] p-1"
            >
              {SCENARIO_PRESETS.map((preset) => {
                const active = preset.key === scenarioKey;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setScenarioKey(preset.key)}
                    className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? "bg-[#1E1E24] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-[13.5px] leading-relaxed text-zinc-200">
              {scenario.summary}
            </p>

            <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#121216] p-3.5">
              <div className="flex items-center justify-between font-mono-data text-[10px] uppercase tracking-[0.05em] text-zinc-500">
                <span>Encoded GSM-7 SMS Packet</span>
                <span className="text-emerald-400">31 bytes · CRC OK</span>
              </div>
              <div className="mt-1.5 break-all font-mono-data text-[11px] font-medium text-zinc-200">
                {sms}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Ambulance className="h-3.5 w-3.5 text-blue-400" strokeWidth={1.75} />
              Assigned:{" "}
              <strong className="font-semibold text-white">
                {routing.ambulanceLabel}
              </strong>
            </span>
            <Link
              href="/dispatch"
              className="inline-flex items-center gap-1 font-semibold text-blue-400 transition-colors hover:text-blue-300"
            >
              Open full map
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        {/* Right: Live Routing Outcome Comparison */}
        <div className="space-y-3.5 p-5 sm:p-6 md:col-span-6">
          {/* Naive Nearest Card */}
          <div className="rounded-xl border border-white/[0.08] border-l-2 border-l-amber-500/70 bg-[#121216] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-400">
                  <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  Nearest Hospital (Naive)
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {routing.naiveNearest.hospital.name}
                </div>
                <div className="mt-0.5 font-mono-data text-[11px] tabular-nums text-zinc-400">
                  {routing.naiveNearest.tDefMin.toFixed(0)} min to definitive care
                  {routing.naiveNearest.transferPenaltyMin > 0
                    ? ` (+${routing.naiveNearest.transferPenaltyMin}m transfer)`
                    : ""}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-mono-data text-[10px] uppercase tracking-[0.06em] text-zinc-500">
                  SURVIVAL
                </div>
                <div className="font-mono-data text-2xl font-semibold leading-tight tabular-nums text-amber-400">
                  {naivePct.toFixed(1)}%
                </div>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-amber-500/80 transition-all duration-300"
                style={{ width: `${naivePct}%` }}
              />
            </div>
          </div>

          {/* PranaTPL Recommended Card */}
          <div className="rounded-xl border border-emerald-500/30 bg-[#121216] p-4 shadow-[0_0_24px_-8px_rgba(16,185,129,0.25)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  PranaTPL Recommended
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {routing.optimal.hospital.name}
                </div>
                <div className="mt-0.5 font-mono-data text-[11px] tabular-nums text-zinc-300">
                  {routing.optimal.tDefMin.toFixed(0)} min to definitive care · Saves{" "}
                  <span className="font-semibold text-emerald-400">
                    {routing.minutesSaved >= 0
                      ? `+${routing.minutesSaved.toFixed(0)}`
                      : routing.minutesSaved.toFixed(0)}{" "}
                    min
                  </span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-mono-data text-[10px] uppercase tracking-[0.06em] text-zinc-500">
                  SURVIVAL
                </div>
                <div className="font-mono-data text-2xl font-semibold leading-tight tabular-nums text-emerald-400">
                  {optimalPct.toFixed(1)}%
                </div>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${optimalPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
