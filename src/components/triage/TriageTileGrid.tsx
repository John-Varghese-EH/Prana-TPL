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

const CARD =
  "prana-squircle rounded-2xl border border-[#27272A] bg-[#18181B] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-5";
const HEADER =
  "flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#E4E4E7]";
const SUB_TAG =
  "font-mono-data text-[10px] font-medium uppercase tracking-[0.08em] text-[#71717A]";
const BTN_BASE =
  "min-h-[54px] touch-manipulation rounded-xl border px-3 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] sm:px-4";
const NEUTRAL_ACTIVE =
  "border-[#FAFAFA] bg-[#FAFAFA] text-[#09090B] shadow-sm";
const SEVERE_ACTIVE =
  "border-[#DC2626] bg-[#DC2626] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]";
const INACTIVE =
  "border-[#27272A] bg-[#09090B] text-[#D4D4D8] hover:border-[#3F3F46] hover:text-white";

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:auto-rows-fr">
      {/* 1. Consciousness (AVPU) */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Brain className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.avpu}
          </h2>
          <span className={SUB_TAG}>Response</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const severe = level === 3;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ avpu: level })}
                className={`${BTN_BASE} flex flex-col items-center justify-center text-center ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                <span
                  className={`font-mono-data mb-0.5 text-[10px] tracking-widest ${
                    active
                      ? severe
                        ? "text-white/80"
                        : "text-[#52525B]"
                      : "text-[#71717A]"
                  }`}
                >
                  {["A", "V", "P", "U"][level]}
                </span>
                <span className="leading-snug">{strings.avpuOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Active Bleeding */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Droplets className="h-4 w-4 text-[#DC2626]" strokeWidth={1.75} />
            {strings.sections.bleeding}
          </h2>
          <span className={SUB_TAG}>Blood Loss</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const severe = level >= 2;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ bleeding: level })}
                className={`${BTN_BASE} flex items-center justify-center text-center leading-snug ${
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
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Shield className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.head}
          </h2>
          <span className={SUB_TAG}>Protection</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
            const active = triage.headInjury === level;
            const severe = level === 2;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => update({ headInjury: level })}
                className={`${BTN_BASE} flex items-center justify-center px-2 text-center text-xs leading-snug sm:text-sm ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                {strings.headOptions[level]}
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={triage.helmetWorn}
            onClick={() => update({ helmetWorn: true })}
            className={`${BTN_BASE} flex items-center justify-center leading-snug ${
              triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.helmetYes}
          </button>
          <button
            type="button"
            aria-pressed={!triage.helmetWorn}
            onClick={() => update({ helmetWorn: false })}
            className={`${BTN_BASE} flex items-center justify-center leading-snug ${
              !triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.helmetNo}
          </button>
        </div>
      </section>

      {/* 4. Breathing / Airway */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Wind className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.airway}
          </h2>
          <span className={SUB_TAG}>Airway</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={!triage.airwayCompromise}
            onClick={() => update({ airwayCompromise: false })}
            className={`${BTN_BASE} flex items-center justify-center leading-snug ${
              !triage.airwayCompromise ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.airwayNormal}
          </button>
          <button
            type="button"
            aria-pressed={triage.airwayCompromise}
            onClick={() => update({ airwayCompromise: true })}
            className={`${BTN_BASE} flex items-center justify-center leading-snug ${
              triage.airwayCompromise ? SEVERE_ACTIVE : INACTIVE
            }`}
          >
            {strings.airwayBlocked}
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-[#A1A1AA]">
          Blocked breathing automatically sends an Advanced Life Support (ALS)
          ambulance.
        </p>
      </section>

      {/* 5. Vehicle Class & Victim Count */}
      <section className={CARD}>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className={HEADER}>
            <Car className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            {strings.sections.vehicle}
          </h2>
          <span className={SUB_TAG}>Scene</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
            const active = triage.vehicleClass === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={active}
                onClick={() => update({ vehicleClass: v })}
                className={`${BTN_BASE} flex items-center justify-center text-center text-xs leading-snug ${
                  active ? NEUTRAL_ACTIVE : INACTIVE
                }`}
              >
                {strings.vehicleOptions[v]}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2">
          <span className="text-xs font-semibold text-[#E4E4E7]">
            {strings.victimCountLabel}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Decrease victim count"
              onClick={() =>
                update({ victimCount: Math.max(1, triage.victimCount - 1) })
              }
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#18181B] text-[#FAFAFA] transition-all hover:border-[#3F3F46] active:scale-[0.95]"
            >
              <Minus className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className="font-mono-data w-7 text-center text-base font-bold tabular-nums text-[#FAFAFA]">
              {triage.victimCount}
            </span>
            <button
              type="button"
              aria-label="Increase victim count"
              onClick={() =>
                update({ victimCount: Math.min(7, triage.victimCount + 1) })
              }
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#18181B] text-[#FAFAFA] transition-all hover:border-[#3F3F46] active:scale-[0.95]"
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
            <AlertTriangle className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
            {strings.sections.entrapment}
          </h2>
          <span className={SUB_TAG}>Rescue</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={!triage.entrapped}
            onClick={() => update({ entrapped: false })}
            className={`${BTN_BASE} flex items-center justify-center leading-snug ${
              !triage.entrapped ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.entrappedNo}
          </button>
          <button
            type="button"
            aria-pressed={triage.entrapped}
            onClick={() => update({ entrapped: true })}
            className={`${BTN_BASE} flex items-center justify-center leading-snug ${
              triage.entrapped ? SEVERE_ACTIVE : INACTIVE
            }`}
          >
            {strings.entrappedYes}
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-[#A1A1AA]">
          Marks rescue and cutting equipment needed for the arriving ambulance.
        </p>
      </section>
    </div>
  );
}
