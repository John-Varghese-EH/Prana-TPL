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
import { GlassSegmentedControl } from "@/components/controls/GlassSegmentedControl";
import { TactileSwitch } from "@/components/controls/TactileSwitch";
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

const SCENARIO_PRESETS: Record<
  string,
  { label: string; summary: string; triage: TriagePayload }
> = {
  head: {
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
  bleed: {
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
  fracture: {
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
};

export function LiveWorkspacePreview() {
  const [scenarioKey, setScenarioKey] = useState("head");
  const [rainNight, setRainNight] = useState(true);
  const scenario = SCENARIO_PRESETS[scenarioKey] ?? SCENARIO_PRESETS.head!;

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

  return (
    <div className="prana-tray-light mx-auto w-full max-w-6xl">
      <div className="prana-card-light overflow-hidden">
        {/* Window Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.07] bg-[#F7F7FA] px-4 py-3 dark:border-white/[0.08] dark:bg-[#0D0D11] sm:px-5">
          <div className="flex items-center gap-2.5">
            <PranaLogo size="sm" showWordmark={false} />
            <span className="text-xs font-semibold text-[#09090B]">
              PranaTPL
            </span>
            <span className="rounded-md border border-black/[0.07] bg-white px-2 py-0.5 font-mono-data text-[10px] text-[#52525B]">
              Dispatch Preview
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#52525B]">
              <CloudRain className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
              <span className="hidden sm:inline">Rain + Night</span>
              <TactileSwitch
                checked={rainNight}
                onCheckedChange={setRainNight}
                ariaLabel="Toggle rain and night routing multipliers"
                accent="blue"
              />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/25 bg-[#ECFDF5] px-2.5 py-0.5 font-mono-data text-[10px] font-semibold text-[#047857]">
              <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
              51-Char SMS Ready
            </span>
          </div>
        </div>

        {/* Interactive Split Preview */}
        <div className="grid grid-cols-1 divide-y divide-black/[0.06] dark:divide-white/[0.08] md:grid-cols-12 md:divide-x md:divide-y-0">
          {/* Left: Scenario & Live Packet */}
          <div className="flex flex-col justify-between p-5 md:col-span-6">
            <div>
              <GlassSegmentedControl
                ariaLabel="Preview crash scenario"
                height={36}
                value={scenarioKey}
                onChange={setScenarioKey}
                options={[
                  { value: "head", label: "Head Injury" },
                  { value: "bleed", label: "Heavy Bleed" },
                  { value: "fracture", label: "Fracture" },
                ]}
              />

              <p className="mt-4 text-[13.5px] leading-relaxed text-[#09090B]">
                {scenario.summary}
              </p>

              <div className="mt-4 rounded-xl border border-black/[0.07] bg-[#F7F7FA] p-3 dark:border-white/[0.08] dark:bg-[#0D0D11]">
                <div className="flex items-center justify-between font-mono-data text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                  <span>Encoded GSM-7 SMS Packet</span>
                  <span className="text-[#059669]">31 bytes · CRC OK</span>
                </div>
                <div className="mt-1.5 break-all font-mono-data text-[11px] font-medium text-[#09090B]">
                  {sms}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-[#52525B]">
              <span className="inline-flex items-center gap-1.5">
                <Ambulance className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
                Assigned: <strong className="text-[#09090B]">{routing.ambulanceLabel}</strong>
              </span>
              <Link
                href="/dispatch"
                className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
              >
                Open full map
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          {/* Right: Live Routing Outcome Comparison */}
          <div className="space-y-3 p-5 md:col-span-6">
            <div className="flex items-start justify-between gap-3 rounded-xl border border-[#D97706]/25 bg-[#FFFBEB] p-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[#B45309]">
                  <AlertTriangle className="h-3 w-3" strokeWidth={1.75} />
                  Nearest Hospital (Naive)
                </div>
                <div className="mt-1 text-sm font-semibold text-[#09090B]">
                  {routing.naiveNearest.hospital.name}
                </div>
                <div className="font-mono-data mt-0.5 text-[11px] text-[#78350F]">
                  T_def {routing.naiveNearest.tDefMin.toFixed(0)} min
                  {routing.naiveNearest.transferPenaltyMin > 0
                    ? ` (includes +${routing.naiveNearest.transferPenaltyMin}m transfer)`
                    : ""}
                </div>
              </div>
              <div className="font-mono-data shrink-0 text-right text-lg font-semibold text-[#B45309]">
                {(routing.naiveNearest.survivalScore * 100).toFixed(1)}%
              </div>
            </div>

            <div className="flex items-start justify-between gap-3 rounded-xl border border-[#059669]/25 bg-[#ECFDF5] p-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[#047857]">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                  PranaTPL Recommended
                </div>
                <div className="mt-1 text-sm font-semibold text-[#09090B]">
                  {routing.optimal.hospital.name}
                </div>
                <div className="font-mono-data mt-0.5 text-[11px] text-[#065F46]">
                  T_def {routing.optimal.tDefMin.toFixed(0)} min · Saves{" "}
                  {routing.minutesSaved >= 0 ? `+${routing.minutesSaved.toFixed(0)}` : routing.minutesSaved.toFixed(0)} min
                </div>
              </div>
              <div className="font-mono-data shrink-0 text-right text-lg font-semibold text-[#047857]">
                {(routing.optimal.survivalScore * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
