"use client";

import type { TriageStrings } from "@/lib/data/i18n";
import type {
  AvpuLevel,
  BleedingLevel,
  HeadInjuryLevel,
  TriagePayload,
  VehicleClass,
} from "@/lib/types/domain";
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Bus,
  Car,
  CheckCircle2,
  Droplet,
  Droplets,
  Eye,
  Footprints,
  HardHat,
  Lock,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Siren,
  Truck,
  Unlock,
  Volume2,
  Wind,
  Zap,
  Bike,
} from "lucide-react";

interface TriageTileGridProps {
  triage: TriagePayload;
  strings: TriageStrings;
  onChange: (next: TriagePayload) => void;
}

type SeverityTone = "green" | "yellow" | "orange" | "red" | "neutral";

const LEGEND =
  "mb-2.5 block text-xs font-medium tracking-[0.01em] text-slate-700 dark:text-zinc-300";

const TRACK =
  "grid w-full gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 sm:flex dark:border-white/[0.07] dark:bg-[#0E0E12]";

const OPT_BASE =
  "flex min-h-[76px] flex-1 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-xl px-2.5 py-3 text-center text-xs leading-tight transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-white sm:text-[13px]";

const OPT_INACTIVE =
  "border border-transparent font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-200";

const ACTIVE_BOX: Record<SeverityTone, string> = {
  green:
    "border border-emerald-600/50 bg-emerald-50 font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-[#0D1613] dark:text-[#10B981] dark:shadow-[inset_0_1px_0_rgba(16,185,129,0.15),0_0_20px_-6px_rgba(16,185,129,0.35)]",
  yellow:
    "border border-amber-500/60 bg-amber-50 font-semibold text-amber-900 dark:border-amber-400/45 dark:bg-[#17130B] dark:text-[#FBBF24] dark:shadow-[inset_0_1px_0_rgba(251,191,36,0.15),0_0_20px_-6px_rgba(245,158,11,0.3)]",
  orange:
    "border border-orange-500/60 bg-orange-50 font-semibold text-orange-900 dark:border-orange-500/45 dark:bg-[#18110C] dark:text-[#FB923C] dark:shadow-[inset_0_1px_0_rgba(251,146,60,0.15),0_0_20px_-6px_rgba(249,115,22,0.35)]",
  red:
    "border border-red-600/60 bg-red-50 font-semibold text-red-800 dark:border-red-500/50 dark:bg-[#190E10] dark:text-[#F87171] dark:shadow-[inset_0_1px_0_rgba(248,113,113,0.15),0_0_20px_-6px_rgba(239,68,68,0.4)]",
  neutral:
    "border border-slate-800 bg-slate-900 font-semibold text-white dark:border-white/[0.16] dark:bg-[#18181D] dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
};

const AVPU_META: Record<AvpuLevel, { tone: SeverityTone; Icon: typeof Eye }> = {
  0: { tone: "green", Icon: Eye },
  1: { tone: "yellow", Icon: Volume2 },
  2: { tone: "orange", Icon: Zap },
  3: { tone: "red", Icon: AlertOctagon },
};

const BLEEDING_META: Record<
  BleedingLevel,
  { tone: SeverityTone; Icon: typeof Droplet }
> = {
  0: { tone: "green", Icon: CheckCircle2 },
  1: { tone: "yellow", Icon: Droplet },
  2: { tone: "orange", Icon: Droplets },
  3: { tone: "red", Icon: AlertTriangle },
};

const HEAD_META: Record<
  HeadInjuryLevel,
  { tone: SeverityTone; Icon: typeof ShieldCheck }
> = {
  0: { tone: "green", Icon: ShieldCheck },
  1: { tone: "orange", Icon: ShieldAlert },
  2: { tone: "red", Icon: Siren },
};

const VEHICLE_ICONS: Record<VehicleClass, typeof Car> = {
  0: Footprints,
  1: Bike,
  2: Bus,
  3: Car,
  4: Truck,
};

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  return (
    <div className="space-y-6">
      {/* Patient Responsiveness */}
      <fieldset>
        <legend className={LEGEND}>{strings.sections.avpu}</legend>
        <div className={`${TRACK} grid-cols-2`}>
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const { tone, Icon } = AVPU_META[level];
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ avpu: level })}
                className={`${OPT_BASE} ${active ? ACTIVE_BOX[tone] : OPT_INACTIVE}`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-5 w-5 shrink-0 transition-opacity ${
                    active ? "opacity-100" : "opacity-55"
                  }`}
                  strokeWidth={1.75}
                />
                <span>{strings.avpuOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Visible Bleeding */}
      <fieldset>
        <legend className={LEGEND}>{strings.sections.bleeding}</legend>
        <div className={`${TRACK} grid-cols-2`}>
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const { tone, Icon } = BLEEDING_META[level];
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ bleeding: level })}
                className={`${OPT_BASE} ${active ? ACTIVE_BOX[tone] : OPT_INACTIVE}`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-5 w-5 shrink-0 transition-opacity ${
                    active ? "opacity-100" : "opacity-55"
                  }`}
                  strokeWidth={1.75}
                />
                <span>{strings.bleedingOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Head, Neck & Helmet */}
      <fieldset>
        <legend className={LEGEND}>{strings.sections.head}</legend>
        <div className="space-y-2.5">
          <div className={`${TRACK} grid-cols-3`}>
            {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
              const active = triage.headInjury === level;
              const { tone, Icon } = HEAD_META[level];
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ headInjury: level })}
                  className={`${OPT_BASE} ${active ? ACTIVE_BOX[tone] : OPT_INACTIVE}`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 transition-opacity ${
                      active ? "opacity-100" : "opacity-55"
                    }`}
                    strokeWidth={1.75}
                  />
                  <span>{strings.headOptions[level]}</span>
                </button>
              );
            })}
          </div>
          <div className={`${TRACK} grid-cols-2`}>
            <button
              type="button"
              aria-pressed={triage.helmetWorn}
              onClick={() => update({ helmetWorn: true })}
              className={`${OPT_BASE} ${
                triage.helmetWorn ? ACTIVE_BOX.green : OPT_INACTIVE
              }`}
            >
              <HardHat
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 transition-opacity ${
                  triage.helmetWorn ? "opacity-100" : "opacity-55"
                }`}
                strokeWidth={1.75}
              />
              <span>{strings.helmetYes}</span>
            </button>
            <button
              type="button"
              aria-pressed={!triage.helmetWorn}
              onClick={() => update({ helmetWorn: false })}
              className={`${OPT_BASE} ${
                !triage.helmetWorn ? ACTIVE_BOX.orange : OPT_INACTIVE
              }`}
            >
              <ShieldOff
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 transition-opacity ${
                  !triage.helmetWorn ? "opacity-100" : "opacity-55"
                }`}
                strokeWidth={1.75}
              />
              <span>{strings.helmetNo}</span>
            </button>
          </div>
        </div>
      </fieldset>

      {/* Breathing */}
      <fieldset>
        <legend className={LEGEND}>{strings.sections.airway}</legend>
        <div className={`${TRACK} grid-cols-2`}>
          <button
            type="button"
            aria-pressed={!triage.airwayCompromise}
            onClick={() => update({ airwayCompromise: false })}
            className={`${OPT_BASE} ${
              !triage.airwayCompromise ? ACTIVE_BOX.green : OPT_INACTIVE
            }`}
          >
            <Wind
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 transition-opacity ${
                !triage.airwayCompromise ? "opacity-100" : "opacity-55"
              }`}
              strokeWidth={1.75}
            />
            <span>{strings.airwayNormal}</span>
          </button>
          <button
            type="button"
            aria-pressed={triage.airwayCompromise}
            onClick={() => update({ airwayCompromise: true })}
            className={`${OPT_BASE} ${
              triage.airwayCompromise ? ACTIVE_BOX.red : OPT_INACTIVE
            }`}
          >
            <AlertCircle
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 transition-opacity ${
                triage.airwayCompromise ? "opacity-100" : "opacity-55"
              }`}
              strokeWidth={1.75}
            />
            <span>{strings.airwayBlocked}</span>
          </button>
        </div>
      </fieldset>

      {/* Vehicle & Number of Injured */}
      <fieldset>
        <legend className={LEGEND}>{strings.sections.vehicle}</legend>
        <div className="space-y-2.5">
          <div className={`${TRACK} grid-cols-2`}>
            {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
              const active = triage.vehicleClass === v;
              const Icon = VEHICLE_ICONS[v];
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ vehicleClass: v })}
                  className={`${OPT_BASE} last:col-span-2 sm:last:col-span-1 ${
                    active ? ACTIVE_BOX.neutral : OPT_INACTIVE
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 transition-opacity ${
                      active ? "opacity-100" : "opacity-55"
                    }`}
                    strokeWidth={1.75}
                  />
                  <span>{strings.vehicleOptions[v]}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-100 px-4 py-2.5 dark:border-white/[0.07] dark:bg-[#0E0E12]">
            <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
              {strings.victimCountLabel}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease injured people"
                onClick={() =>
                  update({ victimCount: Math.max(1, triage.victimCount - 1) })
                }
                className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl border border-slate-300/80 bg-white text-slate-800 transition-colors hover:bg-slate-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 active:scale-[0.95] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#FAFAFA] dark:hover:bg-[#222228] dark:focus-visible:outline-white"
              >
                <Minus aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </button>
              <span
                aria-live="polite"
                className="font-mono-data w-7 text-center text-base font-bold tabular-nums text-slate-950 dark:text-[#FAFAFA]"
              >
                {triage.victimCount}
              </span>
              <button
                type="button"
                aria-label="Increase injured people"
                onClick={() =>
                  update({ victimCount: Math.min(7, triage.victimCount + 1) })
                }
                className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl border border-slate-300/80 bg-white text-slate-800 transition-colors hover:bg-slate-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 active:scale-[0.95] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#FAFAFA] dark:hover:bg-[#222228] dark:focus-visible:outline-white"
              >
                <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      </fieldset>

      {/* Trapped in Vehicle */}
      <fieldset>
        <legend className={LEGEND}>{strings.sections.entrapment}</legend>
        <div className={`${TRACK} grid-cols-2`}>
          <button
            type="button"
            aria-pressed={!triage.entrapped}
            onClick={() => update({ entrapped: false })}
            className={`${OPT_BASE} ${
              !triage.entrapped ? ACTIVE_BOX.green : OPT_INACTIVE
            }`}
          >
            <Unlock
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 transition-opacity ${
                !triage.entrapped ? "opacity-100" : "opacity-55"
              }`}
              strokeWidth={1.75}
            />
            <span>{strings.entrappedNo}</span>
          </button>
          <button
            type="button"
            aria-pressed={triage.entrapped}
            onClick={() => update({ entrapped: true })}
            className={`${OPT_BASE} ${
              triage.entrapped ? ACTIVE_BOX.red : OPT_INACTIVE
            }`}
          >
            <Lock
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 transition-opacity ${
                triage.entrapped ? "opacity-100" : "opacity-55"
              }`}
              strokeWidth={1.75}
            />
            <span>{strings.entrappedYes}</span>
          </button>
        </div>
      </fieldset>
    </div>
  );
}
