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

const NEUTRAL_ACTIVE =
  "border-[#FAFAFA] bg-[#18181B] text-[#FAFAFA]";
const SEVERE_ACTIVE =
  "border-[#EF4444] bg-[#18181B] text-[#EF4444]";
const INACTIVE =
  "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]";

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {/* 1. AVPU Consciousness */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <Brain className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            {strings.sections.avpu}
          </h2>
          <span className="font-mono-data text-[10px] text-[#52525B]">
            BIT 0-1
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const severe = level === 3;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ avpu: level })}
                className={`flex h-10 flex-col items-center justify-center rounded-md border px-1.5 text-center transition-colors ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                <span className="font-mono-data text-[9px] leading-none opacity-65">
                  {["A", "V", "P", "U"][level]}
                </span>
                <span className="mt-0.5 truncate text-[11px] font-medium leading-none">
                  {strings.avpuOptions[level]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Active Bleeding */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <Droplets className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            {strings.sections.bleeding}
          </h2>
          <span className="font-mono-data text-[10px] text-[#52525B]">
            BIT 3-4
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const severe = level >= 2;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ bleeding: level })}
                className={`flex h-10 items-center justify-center rounded-md border px-1.5 text-center text-[11px] font-medium transition-colors ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                {strings.bleedingOptions[level]}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Head / Neck & Helmet */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <Shield className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            {strings.sections.head}
          </h2>
          <span className="font-mono-data text-[10px] text-[#52525B]">
            BIT 5-7
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
            const active = triage.headInjury === level;
            const severe = level === 2;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ headInjury: level })}
                className={`flex h-10 items-center justify-center rounded-md border px-2 text-center text-[11px] font-medium transition-colors ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                {strings.headOptions[level]}
              </button>
            );
          })}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => update({ helmetWorn: true })}
            className={`flex h-9 items-center justify-center rounded-md border text-[11px] font-medium transition-colors ${
              triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.helmetYes}
          </button>
          <button
            type="button"
            onClick={() => update({ helmetWorn: false })}
            className={`flex h-9 items-center justify-center rounded-md border text-[11px] font-medium transition-colors ${
              !triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.helmetNo}
          </button>
        </div>
      </section>

      {/* 4. Breathing / Airway */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <Wind className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            {strings.sections.airway}
          </h2>
          <span className="font-mono-data text-[10px] text-[#52525B]">
            BIT 2
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => update({ airwayCompromise: false })}
            className={`flex h-10 items-center justify-center rounded-md border text-[11px] font-medium transition-colors ${
              !triage.airwayCompromise ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.airwayNormal}
          </button>
          <button
            type="button"
            onClick={() => update({ airwayCompromise: true })}
            className={`flex h-10 items-center justify-center rounded-md border text-[11px] font-medium transition-colors ${
              triage.airwayCompromise ? SEVERE_ACTIVE : INACTIVE
            }`}
          >
            {strings.airwayBlocked}
          </button>
        </div>
        <p className="mt-2 font-mono-data text-[10px] text-[#52525B]">
          Compromised airway automatically upgrades dispatch to ALS priority.
        </p>
      </section>

      {/* 5. Vehicle Class & Victim Count */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <Car className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            {strings.sections.vehicle}
          </h2>
          <span className="font-mono-data text-[10px] text-[#52525B]">
            BIT 8-13
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
            const active = triage.vehicleClass === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => update({ vehicleClass: v })}
                className={`flex h-10 items-center justify-center rounded-md border px-1.5 text-center text-[11px] font-medium transition-colors ${
                  active ? NEUTRAL_ACTIVE : INACTIVE
                }`}
              >
                {strings.vehicleOptions[v]}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between rounded-md border border-[#27272A] bg-[#09090B] px-3 py-1.5">
          <span className="text-[11px] font-medium text-[#A1A1AA]">
            {strings.victimCountLabel}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease victim count"
              onClick={() =>
                update({ victimCount: Math.max(1, triage.victimCount - 1) })
              }
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#27272A] bg-[#18181B] text-[#FAFAFA] hover:border-[#3F3F46]"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <span className="font-mono-data w-6 text-center text-sm font-semibold tabular-nums text-[#FAFAFA]">
              {triage.victimCount}
            </span>
            <button
              type="button"
              aria-label="Increase victim count"
              onClick={() =>
                update({ victimCount: Math.min(7, triage.victimCount + 1) })
              }
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#27272A] bg-[#18181B] text-[#FAFAFA] hover:border-[#3F3F46]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Entrapment */}
      <section className="rounded-lg border border-[#27272A] bg-[#111113] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            {strings.sections.entrapment}
          </h2>
          <span className="font-mono-data text-[10px] text-[#52525B]">
            BIT 15
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => update({ entrapped: false })}
            className={`flex h-10 items-center justify-center rounded-md border text-[11px] font-medium transition-colors ${
              !triage.entrapped ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.entrappedNo}
          </button>
          <button
            type="button"
            onClick={() => update({ entrapped: true })}
            className={`flex h-10 items-center justify-center rounded-md border text-[11px] font-medium transition-colors ${
              triage.entrapped ? SEVERE_ACTIVE : INACTIVE
            }`}
          >
            {strings.entrappedYes}
          </button>
        </div>
        <p className="mt-2 font-mono-data text-[10px] text-[#52525B]">
          Entrapment flags extrication gear for arriving 108/112 unit.
        </p>
      </section>
    </div>
  );
}
