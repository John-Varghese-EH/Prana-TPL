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
  "border-[#FAFAFA] bg-[#222228] text-[#FAFAFA] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]";
const SEVERE_ACTIVE =
  "border-[#EF4444] bg-[#EF4444]/15 text-[#FCA5A5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]";
const INACTIVE =
  "border-white/[0.08] bg-[#09090B] text-[#A1A1AA] hover:border-white/20 hover:bg-[#16161B] hover:text-[#FAFAFA]";

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  return (
    <div className="grid h-full grid-cols-1 gap-4 md:grid-cols-2 md:auto-rows-fr">
      {/* 1. AVPU Consciousness */}
      <section className="prana-card-dark flex flex-col justify-between p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]">
            <Brain className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.avpu}
          </h2>
          <span className="font-mono-data text-[10px] text-[#71717A]">
            RESPONSE
          </span>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const severe = level === 3;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ avpu: level })}
                className={`prana-press flex min-h-[76px] flex-col items-center justify-center rounded-xl border px-2 text-center ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                <span className="font-mono-data text-[10px] leading-none opacity-65">
                  {["A", "V", "P", "U"][level]}
                </span>
                <span className="mt-1.5 text-xs font-semibold leading-tight">
                  {strings.avpuOptions[level]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Active Bleeding */}
      <section className="prana-card-dark flex flex-col justify-between p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]">
            <Droplets className="h-4 w-4 text-[#EF4444]" strokeWidth={1.75} />
            {strings.sections.bleeding}
          </h2>
          <span className="font-mono-data text-[10px] text-[#71717A]">
            BLOOD LOSS
          </span>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const severe = level >= 2;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ bleeding: level })}
                className={`prana-press flex min-h-[76px] items-center justify-center rounded-xl border px-2 text-center text-xs font-semibold ${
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
      <section className="prana-card-dark flex flex-col justify-between p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]">
            <Shield className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.head}
          </h2>
          <span className="font-mono-data text-[10px] text-[#71717A]">
            PROTECTION
          </span>
        </div>
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2.5">
            {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
              const active = triage.headInjury === level;
              const severe = level === 2;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => update({ headInjury: level })}
                  className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border px-2 text-center text-xs font-semibold ${
                    active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                  }`}
                >
                  {strings.headOptions[level]}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => update({ helmetWorn: true })}
              className={`prana-press flex min-h-[48px] items-center justify-center rounded-xl border text-xs font-semibold ${
                triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
              }`}
            >
              {strings.helmetYes}
            </button>
            <button
              type="button"
              onClick={() => update({ helmetWorn: false })}
              className={`prana-press flex min-h-[48px] items-center justify-center rounded-xl border text-xs font-semibold ${
                !triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
              }`}
            >
              {strings.helmetNo}
            </button>
          </div>
        </div>
      </section>

      {/* 4. Breathing / Airway */}
      <section className="prana-card-dark flex flex-col justify-between p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]">
            <Wind className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.airway}
          </h2>
          <span className="font-mono-data text-[10px] text-[#71717A]">
            AIRWAY
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-between gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => update({ airwayCompromise: false })}
              className={`prana-press flex min-h-[76px] items-center justify-center rounded-xl border px-3 text-center text-xs font-semibold ${
                !triage.airwayCompromise ? NEUTRAL_ACTIVE : INACTIVE
              }`}
            >
              {strings.airwayNormal}
            </button>
            <button
              type="button"
              onClick={() => update({ airwayCompromise: true })}
              className={`prana-press flex min-h-[76px] items-center justify-center rounded-xl border px-3 text-center text-xs font-semibold ${
                triage.airwayCompromise ? SEVERE_ACTIVE : INACTIVE
              }`}
            >
              {strings.airwayBlocked}
            </button>
          </div>
          <p className="text-[11px] text-[#71717A]">
            Compromised airway automatically upgrades dispatch to Type D (ALS).
          </p>
        </div>
      </section>

      {/* 5. Vehicle Class & Victim Count */}
      <section className="prana-card-dark flex flex-col justify-between p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]">
            <Car className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.vehicle}
          </h2>
          <span className="font-mono-data text-[10px] text-[#71717A]">
            SCENE
          </span>
        </div>
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
              const active = triage.vehicleClass === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => update({ vehicleClass: v })}
                  className={`prana-press flex min-h-[56px] items-center justify-center rounded-xl border px-1.5 text-center text-[11px] font-semibold ${
                    active ? NEUTRAL_ACTIVE : INACTIVE
                  }`}
                >
                  {strings.vehicleOptions[v]}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090B] px-3.5 py-2.5">
            <span className="text-xs font-medium text-[#D4D4D8]">
              {strings.victimCountLabel}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease victim count"
                onClick={() =>
                  update({ victimCount: Math.max(1, triage.victimCount - 1) })
                }
                className="prana-press flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#18181D] text-[#FAFAFA] hover:bg-[#27272D]"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <span className="font-mono-data w-6 text-center text-base font-semibold text-[#FAFAFA]">
                {triage.victimCount}
              </span>
              <button
                type="button"
                aria-label="Increase victim count"
                onClick={() =>
                  update({ victimCount: Math.min(7, triage.victimCount + 1) })
                }
                className="prana-press flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#18181D] text-[#FAFAFA] hover:bg-[#27272D]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Entrapment */}
      <section className="prana-card-dark flex flex-col justify-between p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]">
            <AlertTriangle className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
            {strings.sections.entrapment}
          </h2>
          <span className="font-mono-data text-[10px] text-[#71717A]">
            RESCUE
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-between gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => update({ entrapped: false })}
              className={`prana-press flex min-h-[76px] items-center justify-center rounded-xl border px-3 text-center text-xs font-semibold ${
                !triage.entrapped ? NEUTRAL_ACTIVE : INACTIVE
              }`}
            >
              {strings.entrappedNo}
            </button>
            <button
              type="button"
              onClick={() => update({ entrapped: true })}
              className={`prana-press flex min-h-[76px] items-center justify-center rounded-xl border px-3 text-center text-xs font-semibold ${
                triage.entrapped ? SEVERE_ACTIVE : INACTIVE
              }`}
            >
              {strings.entrappedYes}
            </button>
          </div>
          <p className="text-[11px] text-[#71717A]">
            Entrapment flags extrication gear for the arriving 108/112 unit.
          </p>
        </div>
      </section>
    </div>
  );
}
