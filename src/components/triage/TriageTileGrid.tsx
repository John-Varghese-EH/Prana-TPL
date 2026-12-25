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
  AlertTriangle,
  Brain,
  Car,
  Droplets,
  Minus,
  Plus,
  Shield,
  Wind,
} from "lucide-react";

interface TriageTileGridProps {
  triage: TriagePayload;
  strings: TriageStrings;
  onChange: (next: TriagePayload) => void;
}

type SeverityTone = "green" | "yellow" | "orange" | "red" | "neutral";

const CARD =
  "rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:p-6 dark:border-white/[0.07] dark:bg-[#0E0E11] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";
const HEADER =
  "flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-[#E4E4E7]";
const SUB_TAG =
  "font-mono-data text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500 dark:text-[#71717A]";

const TRACK =
  "grid w-full gap-1 rounded-xl border border-slate-300/80 bg-slate-100 p-1 sm:flex dark:border-white/[0.08] dark:bg-[#0B0B0E]";

const OPT_BASE =
  "flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm transition-all duration-150";
const OPT_INACTIVE =
  "font-medium text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200";

const ACTIVE_BOX: Record<SeverityTone, string> = {
  green:
    "border border-emerald-600/50 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-500/40 dark:bg-[#0D1613] dark:text-[#10B981] dark:shadow-[inset_0_1px_0_rgba(16,185,129,0.15),0_0_20px_-6px_rgba(16,185,129,0.35)]",
  yellow:
    "border border-amber-500/60 bg-amber-50 font-semibold text-amber-800 dark:border-amber-400/45 dark:bg-[#17130B] dark:text-[#FBBF24] dark:shadow-[inset_0_1px_0_rgba(251,191,36,0.15),0_0_20px_-6px_rgba(245,158,11,0.3)]",
  orange:
    "border border-orange-500/60 bg-orange-50 font-semibold text-orange-800 dark:border-orange-500/45 dark:bg-[#18110C] dark:text-[#FB923C] dark:shadow-[inset_0_1px_0_rgba(251,146,60,0.15),0_0_20px_-6px_rgba(249,115,22,0.35)]",
  red:
    "border border-red-600/60 bg-red-50 font-semibold text-red-700 dark:border-red-500/50 dark:bg-[#190E10] dark:text-[#F87171] dark:shadow-[inset_0_1px_0_rgba(248,113,113,0.15),0_0_20px_-6px_rgba(239,68,68,0.4)]",
  neutral:
    "border border-slate-800 bg-slate-900 font-semibold text-white dark:border-white/[0.16] dark:bg-[#18181D] dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
};

const AVPU_TONES: Record<AvpuLevel, SeverityTone> = {
  0: "green",
  1: "yellow",
  2: "orange",
  3: "red",
};

const BLEEDING_TONES: Record<BleedingLevel, SeverityTone> = {
  0: "green",
  1: "yellow",
  2: "orange",
  3: "red",
};

const HEAD_TONES: Record<HeadInjuryLevel, SeverityTone> = {
  0: "green",
  1: "orange",
  2: "red",
};

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  const activeDot = (active: boolean) =>
    active ? (
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current shadow-[0_0_8px_currentColor]"
      />
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Consciousness (AVPU) */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Brain className="h-4 w-4 text-slate-500 dark:text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.avpu}
          </h2>
          <span className={SUB_TAG}>Response</span>
        </div>
        <div className={`${TRACK} grid-cols-2`}>
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const tone = AVPU_TONES[level];
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ avpu: level })}
                className={`${OPT_BASE} ${active ? ACTIVE_BOX[tone] : OPT_INACTIVE}`}
              >
                {activeDot(active)}
                <span className="font-mono-data text-[11px] opacity-75">
                  {["A", "V", "P", "U"][level]}
                </span>
                <span className="truncate">{strings.avpuOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Active Bleeding */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Droplets className="h-4 w-4 text-red-500" strokeWidth={1.75} />
            {strings.sections.bleeding}
          </h2>
          <span className={SUB_TAG}>Blood Loss</span>
        </div>
        <div className={`${TRACK} grid-cols-2`}>
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const tone = BLEEDING_TONES[level];
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ bleeding: level })}
                className={`${OPT_BASE} ${active ? ACTIVE_BOX[tone] : OPT_INACTIVE}`}
              >
                {activeDot(active)}
                <span>{strings.bleedingOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Head / Neck & Helmet */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Shield className="h-4 w-4 text-slate-500 dark:text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.head}
          </h2>
          <span className={SUB_TAG}>Protection</span>
        </div>
        <div className="space-y-2.5">
          <div className={`${TRACK} grid-cols-3`}>
            {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
              const active = triage.headInjury === level;
              const tone = HEAD_TONES[level];
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ headInjury: level })}
                  className={`${OPT_BASE} px-2 text-xs sm:px-4 sm:text-sm ${
                    active ? ACTIVE_BOX[tone] : OPT_INACTIVE
                  }`}
                >
                  {activeDot(active)}
                  <span className="truncate">{strings.headOptions[level]}</span>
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
              {activeDot(triage.helmetWorn)}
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
              {activeDot(!triage.helmetWorn)}
              <span>{strings.helmetNo}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Breathing / Airway */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Wind className="h-4 w-4 text-slate-500 dark:text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.airway}
          </h2>
          <span className={SUB_TAG}>Airway</span>
        </div>
        <div className={`${TRACK} grid-cols-1 sm:flex`}>
          <button
            type="button"
            aria-pressed={!triage.airwayCompromise}
            onClick={() => update({ airwayCompromise: false })}
            className={`${OPT_BASE} ${
              !triage.airwayCompromise ? ACTIVE_BOX.green : OPT_INACTIVE
            }`}
          >
            {activeDot(!triage.airwayCompromise)}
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
            {activeDot(triage.airwayCompromise)}
            <span>{strings.airwayBlocked}</span>
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-[#A1A1AA]">
          Blocked breathing automatically sends an Advanced Life Support (ALS)
          ambulance.
        </p>
      </section>

      {/* 5. Vehicle Class & Victim Count */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Car className="h-4 w-4 text-slate-500 dark:text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.vehicle}
          </h2>
          <span className={SUB_TAG}>Scene</span>
        </div>
        <div className={`${TRACK} grid-cols-2`}>
          {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
            const active = triage.vehicleClass === v;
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
                {activeDot(active)}
                <span className="truncate">{strings.vehicleOptions[v]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-300/80 bg-slate-100 px-4 py-2 dark:border-white/[0.08] dark:bg-[#0B0B0E]">
          <span className="text-sm font-medium text-slate-700 dark:text-[#E4E4E7]">
            {strings.victimCountLabel}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Decrease victim count"
              onClick={() =>
                update({ victimCount: Math.max(1, triage.victimCount - 1) })
              }
              className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-lg border border-slate-300/80 bg-white text-slate-800 transition-colors hover:bg-slate-200/70 active:scale-[0.95] dark:border-white/[0.1] dark:bg-[#1C1C22] dark:text-[#FAFAFA] dark:hover:bg-[#27272F]"
            >
              <Minus className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className="font-mono-data w-7 text-center text-base font-bold tabular-nums text-slate-950 dark:text-[#FAFAFA]">
              {triage.victimCount}
            </span>
            <button
              type="button"
              aria-label="Increase victim count"
              onClick={() =>
                update({ victimCount: Math.min(7, triage.victimCount + 1) })
              }
              className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-lg border border-slate-300/80 bg-white text-slate-800 transition-colors hover:bg-slate-200/70 active:scale-[0.95] dark:border-white/[0.1] dark:bg-[#1C1C22] dark:text-[#FAFAFA] dark:hover:bg-[#27272F]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Entrapment */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <AlertTriangle className="h-4 w-4 text-amber-500" strokeWidth={1.75} />
            {strings.sections.entrapment}
          </h2>
          <span className={SUB_TAG}>Rescue</span>
        </div>
        <div className={`${TRACK} grid-cols-2`}>
          <button
            type="button"
            aria-pressed={!triage.entrapped}
            onClick={() => update({ entrapped: false })}
            className={`${OPT_BASE} ${
              !triage.entrapped ? ACTIVE_BOX.green : OPT_INACTIVE
            }`}
          >
            {activeDot(!triage.entrapped)}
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
            {activeDot(triage.entrapped)}
            <span>{strings.entrappedYes}</span>
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-[#A1A1AA]">
          Marks rescue and cutting equipment needed for the arriving ambulance.
        </p>
      </section>
    </div>
  );
}
