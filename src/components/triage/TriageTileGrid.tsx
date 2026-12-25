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
  "rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:p-6 dark:border-white/[0.07] dark:bg-[#0E0E11] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";
const HEADER =
  "flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-zinc-400";
const BIT_TAG =
  "font-mono-data text-[11px] text-slate-500 dark:text-zinc-600";
const BTN_BASE =
  "min-h-[54px] touch-manipulation rounded-xl border px-3 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] sm:px-4";
const NEUTRAL_ACTIVE =
  "border-slate-900 bg-slate-900 text-white shadow-[0_2px_10px_rgba(15,23,42,0.2)] dark:border-white dark:bg-zinc-100 dark:text-zinc-950 dark:shadow-[0_2px_12px_rgba(255,255,255,0.12),inset_0_1px_0_rgba(255,255,255,1)]";
const SEVERE_ACTIVE =
  "border-[#F87171]/40 bg-gradient-to-b from-[#EF4444] to-[#DC2626] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_18px_-4px_rgba(220,38,38,0.55)]";
const INACTIVE =
  "border-slate-300/80 bg-slate-100/90 text-slate-800 hover:bg-slate-200/80 dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-300 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]";

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* 1. AVPU Consciousness */}
      <section className={CARD}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={HEADER}>
            <Brain className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-500" strokeWidth={1.75} />
            {strings.sections.avpu}
          </h2>
          <span className={BIT_TAG}>BIT 0-1</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const severe = level === 3;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ avpu: level })}
                className={`${BTN_BASE} flex flex-col items-center justify-center text-center ${
                  active ? (severe ? SEVERE_ACTIVE : NEUTRAL_ACTIVE) : INACTIVE
                }`}
              >
                <span
                  className={`font-mono-data mb-0.5 text-[10px] tracking-widest ${
                    active
                      ? severe
                        ? "text-white/75"
                        : "text-white/70 dark:text-zinc-950/60"
                      : "text-slate-500 dark:text-zinc-500"
                  }`}
                >
                  {["A", "V", "P", "U"][level]}
                </span>
                <span className="leading-none">{strings.avpuOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Active Bleeding */}
      <section className={CARD}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={HEADER}>
            <Droplets className="h-3.5 w-3.5 text-red-500" strokeWidth={1.75} />
            {strings.sections.bleeding}
          </h2>
          <span className={BIT_TAG}>BIT 3-4</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const severe = level >= 2;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ bleeding: level })}
                className={`${BTN_BASE} flex items-center justify-center text-center ${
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
        <div className="mb-4 flex items-center justify-between">
          <h2 className={HEADER}>
            <Shield className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-500" strokeWidth={1.75} />
            {strings.sections.head}
          </h2>
          <span className={BIT_TAG}>BIT 5-7</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
            const active = triage.headInjury === level;
            const severe = level === 2;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ headInjury: level })}
                className={`${BTN_BASE} flex items-center justify-center px-2 text-center text-xs sm:px-4 sm:text-sm ${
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
            onClick={() => update({ helmetWorn: true })}
            className={`${BTN_BASE} flex items-center justify-center ${
              triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.helmetYes}
          </button>
          <button
            type="button"
            onClick={() => update({ helmetWorn: false })}
            className={`${BTN_BASE} flex items-center justify-center ${
              !triage.helmetWorn ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.helmetNo}
          </button>
        </div>
      </section>

      {/* 4. Breathing / Airway */}
      <section className={CARD}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={HEADER}>
            <Wind className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-500" strokeWidth={1.75} />
            {strings.sections.airway}
          </h2>
          <span className={BIT_TAG}>BIT 2</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => update({ airwayCompromise: false })}
            className={`${BTN_BASE} flex items-center justify-center ${
              !triage.airwayCompromise ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.airwayNormal}
          </button>
          <button
            type="button"
            onClick={() => update({ airwayCompromise: true })}
            className={`${BTN_BASE} flex items-center justify-center ${
              triage.airwayCompromise ? SEVERE_ACTIVE : INACTIVE
            }`}
          >
            {strings.airwayBlocked}
          </button>
        </div>
        <p className="mt-3 font-mono-data text-[11px] text-slate-500 dark:text-zinc-600">
          Compromised airway automatically upgrades dispatch to ALS priority.
        </p>
      </section>

      {/* 5. Vehicle Class & Victim Count */}
      <section className={CARD}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={HEADER}>
            <Car className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-500" strokeWidth={1.75} />
            {strings.sections.vehicle}
          </h2>
          <span className={BIT_TAG}>BIT 8-13</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
            const active = triage.vehicleClass === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => update({ vehicleClass: v })}
                className={`${BTN_BASE} flex items-center justify-center text-center last:col-span-2 sm:last:col-span-1 ${
                  active ? NEUTRAL_ACTIVE : INACTIVE
                }`}
              >
                {strings.vehicleOptions[v]}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-100/80 px-4 py-2.5 dark:border-white/[0.07] dark:bg-black/30">
          <span className="text-sm font-semibold text-slate-800 dark:text-zinc-300">
            {strings.victimCountLabel}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease victim count"
              onClick={() =>
                update({ victimCount: Math.max(1, triage.victimCount - 1) })
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300/80 bg-white text-slate-800 transition-all duration-150 hover:bg-slate-200/80 active:scale-[0.95] dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
            >
              <Minus className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className="font-mono-data w-7 text-center text-base font-bold tabular-nums text-slate-950 dark:text-zinc-100">
              {triage.victimCount}
            </span>
            <button
              type="button"
              aria-label="Increase victim count"
              onClick={() =>
                update({ victimCount: Math.min(7, triage.victimCount + 1) })
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300/80 bg-white text-slate-800 transition-all duration-150 hover:bg-slate-200/80 active:scale-[0.95] dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Entrapment */}
      <section className={CARD}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={HEADER}>
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.75} />
            {strings.sections.entrapment}
          </h2>
          <span className={BIT_TAG}>BIT 15</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => update({ entrapped: false })}
            className={`${BTN_BASE} flex items-center justify-center ${
              !triage.entrapped ? NEUTRAL_ACTIVE : INACTIVE
            }`}
          >
            {strings.entrappedNo}
          </button>
          <button
            type="button"
            onClick={() => update({ entrapped: true })}
            className={`${BTN_BASE} flex items-center justify-center ${
              triage.entrapped ? SEVERE_ACTIVE : INACTIVE
            }`}
          >
            {strings.entrappedYes}
          </button>
        </div>
        <p className="mt-3 font-mono-data text-[11px] text-slate-500 dark:text-zinc-600">
          Entrapment flags extrication gear for arriving 108/112 unit.
        </p>
      </section>
    </div>
  );
}
