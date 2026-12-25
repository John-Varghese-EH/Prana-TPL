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

export function TriageTileGrid({ triage, strings, onChange }: TriageTileGridProps) {
  const update = (patch: Partial<TriagePayload>) => {
    const next: TriagePayload = { ...triage, ...patch };
    next.unconscious = next.avpu === 3;
    onChange(next);
  };

  const inactiveBtn =
    "border-black/[0.08] bg-[#F7F7FA] text-[#3F3F46] hover:border-black/[0.16] hover:bg-black/[0.04] dark:border-[#27272A] dark:bg-[#09090B]/60 dark:text-[#D4D4D8] dark:hover:border-[#3F3F46] dark:hover:bg-[#09090B]/80";

  return (
    <div className="space-y-4">
      {/* 1. AVPU Consciousness */}
      <section className="prana-card-light p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <Brain className="h-3.5 w-3.5 text-[#09090B] dark:text-[#FAFAFA]" strokeWidth={1.75} />
            {strings.sections.avpu}
          </h2>
          <span className="font-mono-data text-[11px] text-[#71717A]">
            BIT 0-1
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {([0, 1, 2, 3] as AvpuLevel[]).map((level) => {
            const active = triage.avpu === level;
            const tone =
              level === 3
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]"
                : level === 2
                ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309] dark:bg-[#D97706]/20 dark:text-[#FCD34D]"
                : level === 1
                ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#2563EB]/20 dark:text-[#93C5FD]"
                : "border-[#059669] bg-[#ECFDF5] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]";
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ avpu: level })}
                className={`prana-press flex min-h-[64px] flex-col items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold ${
                  active ? tone : inactiveBtn
                }`}
              >
                <span className="font-mono-data text-[10px] opacity-70">
                  {["A", "V", "P", "U"][level]}
                </span>
                <span className="leading-tight">{strings.avpuOptions[level]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Active Bleeding */}
      <section className="prana-card-light p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <Droplets className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
            {strings.sections.bleeding}
          </h2>
          <span className="font-mono-data text-[11px] text-[#71717A]">
            BIT 3-4
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {([0, 1, 2, 3] as BleedingLevel[]).map((level) => {
            const active = triage.bleeding === level;
            const tone =
              level >= 2
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]"
                : level === 1
                ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309] dark:bg-[#D97706]/20 dark:text-[#FCD34D]"
                : "border-[#059669] bg-[#ECFDF5] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]";
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ bleeding: level })}
                className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold ${
                  active ? tone : inactiveBtn
                }`}
              >
                {strings.bleedingOptions[level]}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Head / Neck & Helmet */}
      <section className="prana-card-light p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <Shield className="h-3.5 w-3.5 text-[#09090B] dark:text-[#FAFAFA]" strokeWidth={1.75} />
            {strings.sections.head}
          </h2>
          <span className="font-mono-data text-[11px] text-[#71717A]">
            BIT 5-7
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([0, 1, 2] as HeadInjuryLevel[]).map((level) => {
            const active = triage.headInjury === level;
            const tone =
              level === 2
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]"
                : level === 1
                ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309] dark:bg-[#D97706]/20 dark:text-[#FCD34D]"
                : "border-[#059669] bg-[#ECFDF5] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]";
            return (
              <button
                key={level}
                type="button"
                onClick={() => update({ headInjury: level })}
                className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold ${
                  active ? tone : inactiveBtn
                }`}
              >
                {strings.headOptions[level]}
              </button>
            );
          })}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => update({ helmetWorn: true })}
            className={`prana-press flex min-h-[52px] items-center justify-center rounded-xl border text-sm font-medium ${
              triage.helmetWorn
                ? "border-[#059669] bg-[#ECFDF5] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]"
                : "border-black/[0.08] bg-[#F7F7FA] text-[#52525B] hover:border-black/[0.16] dark:border-[#27272A] dark:bg-[#09090B]/60 dark:text-[#A1A1AA]"
            }`}
          >
            {strings.helmetYes}
          </button>
          <button
            type="button"
            onClick={() => update({ helmetWorn: false })}
            className={`prana-press flex min-h-[52px] items-center justify-center rounded-xl border text-sm font-medium ${
              !triage.helmetWorn
                ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309] dark:bg-[#D97706]/15 dark:text-[#FCD34D]"
                : "border-black/[0.08] bg-[#F7F7FA] text-[#52525B] hover:border-black/[0.16] dark:border-[#27272A] dark:bg-[#09090B]/60 dark:text-[#A1A1AA]"
            }`}
          >
            {strings.helmetNo}
          </button>
        </div>
      </section>

      {/* 4. Breathing / Airway */}
      <section className="prana-card-light p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <Wind className="h-3.5 w-3.5 text-[#09090B] dark:text-[#FAFAFA]" strokeWidth={1.75} />
            {strings.sections.airway}
          </h2>
          <span className="font-mono-data text-[11px] text-[#71717A]">
            BIT 2
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => update({ airwayCompromise: false })}
            className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border text-sm font-semibold ${
              !triage.airwayCompromise
                ? "border-[#059669] bg-[#ECFDF5] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]"
                : inactiveBtn
            }`}
          >
            {strings.airwayNormal}
          </button>
          <button
            type="button"
            onClick={() => update({ airwayCompromise: true })}
            className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border text-sm font-semibold ${
              triage.airwayCompromise
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]"
                : inactiveBtn
            }`}
          >
            {strings.airwayBlocked}
          </button>
        </div>
      </section>

      {/* 5. Vehicle Class & Victim Count */}
      <section className="prana-card-light p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <Car className="h-3.5 w-3.5 text-[#09090B] dark:text-[#FAFAFA]" strokeWidth={1.75} />
            {strings.sections.vehicle}
          </h2>
          <span className="font-mono-data text-[11px] text-[#71717A]">
            BIT 8-13
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {([0, 1, 2, 3, 4] as VehicleClass[]).map((v) => {
            const active = triage.vehicleClass === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => update({ vehicleClass: v })}
                className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border px-1.5 text-center text-xs font-semibold ${
                  active
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#2563EB]/20 dark:text-[#93C5FD]"
                    : inactiveBtn
                }`}
              >
                {strings.vehicleOptions[v]}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-black/[0.08] bg-[#F7F7FA] px-3 py-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <span className="text-sm font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
            {strings.victimCountLabel}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease victim count"
              onClick={() =>
                update({ victimCount: Math.max(1, triage.victimCount - 1) })
              }
              className="prana-press flex h-10 w-10 items-center justify-center rounded-lg border border-black/[0.1] bg-white text-[#09090B] shadow-sm hover:bg-[#F4F4F5] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              <Minus className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <span className="font-mono-data w-8 text-center text-lg font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              {triage.victimCount}
            </span>
            <button
              type="button"
              aria-label="Increase victim count"
              onClick={() =>
                update({ victimCount: Math.min(7, triage.victimCount + 1) })
              }
              className="prana-press flex h-10 w-10 items-center justify-center rounded-lg border border-black/[0.1] bg-white text-[#09090B] shadow-sm hover:bg-[#F4F4F5] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Entrapment */}
      <section className="prana-card-light p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" strokeWidth={1.75} />
            {strings.sections.entrapment}
          </h2>
          <span className="font-mono-data text-[11px] text-[#71717A]">
            BIT 15
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => update({ entrapped: false })}
            className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border text-sm font-semibold ${
              !triage.entrapped
                ? "border-[#059669] bg-[#ECFDF5] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]"
                : inactiveBtn
            }`}
          >
            {strings.entrappedNo}
          </button>
          <button
            type="button"
            onClick={() => update({ entrapped: true })}
            className={`prana-press flex min-h-[64px] items-center justify-center rounded-xl border text-sm font-semibold ${
              triage.entrapped
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]"
                : inactiveBtn
            }`}
          >
            {strings.entrappedYes}
          </button>
        </div>
      </section>
    </div>
  );
}
