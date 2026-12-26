"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { TactileSwitch } from "@/components/controls/TactileSwitch";
import type {
  ErCapacityStatus,
  HospitalLiveStatus,
  MergedHospital,
} from "@/lib/types/domain";

interface CapacityHeartbeatProps {
  hospital: MergedHospital;
  saving: boolean;
  onUpdate: (next: HospitalLiveStatus) => void;
}

const STATUS_DOT: Record<ErCapacityStatus, string> = {
  GREEN: "bg-[#10B981]",
  AMBER: "bg-[#D97706]",
  RED: "bg-[#EF4444]",
};

export function CapacityHeartbeat({
  hospital,
  saving,
  onUpdate,
}: CapacityHeartbeatProps) {
  const live = hospital.liveStatus;
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);

  const ageSec =
    nowMs === null ? null : Math.max(0, Math.floor((nowMs - live.lastHeartbeatAt) / 1000));
  const bedRatio = Math.min(
    100,
    Math.max(0, (live.availableTraumaBeds / Math.max(1, hospital.totalTraumaBeds)) * 100)
  );

  const commit = (patch: Partial<HospitalLiveStatus>) => {
    onUpdate({
      ...live,
      ...patch,
      hospitalId: hospital.id,
      lastHeartbeatAt: Date.now(),
      updatedBy: "er-nodal-officer",
    });
  };

  return (
    <section className="overflow-hidden rounded-lg border border-[#27272A] bg-[#111113]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            ER Capacity Heartbeat
          </h2>
          {hospital.isStale && (
            <span className="rounded border border-[#D97706]/40 bg-[#18181B] px-1.5 py-0.5 font-mono-data text-[9px] font-semibold text-[#D97706]">
              STALE &gt;30m
            </span>
          )}
        </div>
        <div className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
          Last Heartbeat:{" "}
          <span suppressHydrationWarning className="text-[#D4D4D8]">
            {ageSec === null ? "Syncing..." : `${ageSec}s ago - Synced`}
          </span>
        </div>
      </div>

      {/* Flat Hairline-Divided Readiness Strip */}
      <div className="grid grid-cols-1 divide-y divide-[#27272A] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {/* 1. ER Status Segmented Switch */}
        <div className="flex flex-col justify-between gap-2.5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Status
            </span>
            <span className="font-mono-data text-[10px] tabular-nums text-[#52525B]">
              {live.status === "GREEN"
                ? "+0m queue"
                : live.status === "AMBER"
                ? "+12m queue"
                : "+35m queue"}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="ER capacity status"
            className="grid grid-cols-3 gap-1 rounded-xl border border-[#27272A] bg-[#09090B] p-1 lg:rounded-md"
          >
            {(["GREEN", "AMBER", "RED"] as ErCapacityStatus[]).map((st) => {
              const active = live.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => commit({ status: st })}
                  className={`flex h-12 touch-manipulation items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-all active:scale-[0.98] lg:h-7 lg:rounded-[4px] lg:text-[10px] ${
                    active
                      ? "border-[#3F3F46] bg-[#18181B] text-[#FAFAFA]"
                      : "border-transparent text-[#71717A] hover:text-[#D4D4D8]"
                  }`}
                >
                  {active && (
                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[st]}`} />
                  )}
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2 & 3. 24x7 CT Scanner + Blood Bank (2-col on mobile, flat strip on desktop) */}
        <div className="grid grid-cols-2 divide-x divide-[#27272A] lg:contents">
          <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    live.ctOperational ? "bg-[#10B981]" : "bg-[#EF4444]"
                  }`}
                />
                24x7 CT Scanner
              </div>
              <div className="mt-0.5 pl-3.5 font-mono-data text-[10px] text-[#71717A]">
                {live.ctOperational ? "Operational" : "Offline"}
              </div>
            </div>
            <TactileSwitch
              checked={live.ctOperational}
              disabled={saving}
              onCheckedChange={(checked) => commit({ ctOperational: checked })}
              ariaLabel="Toggle 24x7 CT scanner status"
              accent="emerald"
            />
          </div>

          <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    live.bloodBankReady ? "bg-[#10B981]" : "bg-[#EF4444]"
                  }`}
                />
                Blood Bank
              </div>
              <div className="mt-0.5 pl-3.5 font-mono-data text-[10px] text-[#71717A]">
                {live.bloodBankReady ? "Ready (MTP)" : "Unavailable"}
              </div>
            </div>
            <TactileSwitch
              checked={live.bloodBankReady}
              disabled={saving}
              onCheckedChange={(checked) => commit({ bloodBankReady: checked })}
              ariaLabel="Toggle blood bank readiness"
              accent="emerald"
            />
          </div>
        </div>

        {/* 4. Trauma Beds Stepper + 4px Capacity Bar */}
        <div className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
                Trauma Beds
              </div>
              <div className="font-mono-data text-sm font-semibold tabular-nums text-[#FAFAFA] lg:text-xs">
                {live.availableTraumaBeds}
                <span className="font-normal text-[#52525B]">
                  {" "}
                  / {hospital.totalTraumaBeds}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 lg:gap-1">
              <button
                type="button"
                aria-label="Decrease available trauma beds"
                onClick={() =>
                  commit({
                    availableTraumaBeds: Math.max(0, live.availableTraumaBeds - 1),
                  })
                }
                className="flex h-12 w-12 touch-manipulation items-center justify-center rounded-xl border border-[#27272A] bg-[#18181B] text-[#FAFAFA] transition-all hover:border-[#3F3F46] active:scale-[0.96] lg:h-7 lg:w-7 lg:rounded-md"
              >
                <Minus className="h-4 w-4 lg:h-3 lg:w-3" strokeWidth={1.75} />
              </button>
              <span className="font-mono-data w-8 text-center text-base font-semibold tabular-nums text-[#FAFAFA] lg:w-7 lg:text-xs">
                {live.availableTraumaBeds}
              </span>
              <button
                type="button"
                aria-label="Increase available trauma beds"
                onClick={() =>
                  commit({
                    availableTraumaBeds: Math.min(
                      hospital.totalTraumaBeds,
                      live.availableTraumaBeds + 1
                    ),
                  })
                }
                className="flex h-12 w-12 touch-manipulation items-center justify-center rounded-xl border border-[#27272A] bg-[#18181B] text-[#FAFAFA] transition-all hover:border-[#3F3F46] active:scale-[0.96] lg:h-7 lg:w-7 lg:rounded-md"
              >
                <Plus className="h-4 w-4 lg:h-3 lg:w-3" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="h-1 w-full overflow-hidden rounded-sm bg-[#27272A]">
            <div
              className={`h-full transition-all duration-300 ${STATUS_DOT[live.status]}`}
              style={{ width: `${bedRatio}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
