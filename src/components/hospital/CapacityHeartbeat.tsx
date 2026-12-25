"use client";

import { Activity, Droplets, Minus, Plus, Scan } from "lucide-react";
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

export function CapacityHeartbeat({
  hospital,
  saving,
  onUpdate,
}: CapacityHeartbeatProps) {
  const live = hospital.liveStatus;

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
    <section className="prana-card-light p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#09090B]">
              2-Tap ER Capacity Heartbeat
            </h2>
            {hospital.isStale && (
              <span className="rounded-md border border-[#D97706]/30 bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                STALE (&gt;4H)
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#52525B]">
            Updates propagate immediately to all open Dispatch Command consoles.
          </p>
        </div>

        <div className="text-right font-mono-data text-[11px] text-[#52525B]">
          <div>Last Heartbeat</div>
          <div className="font-semibold text-[#09090B]">
            {new Date(live.lastHeartbeatAt).toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Large Segmented Status Control */}
      <div
        role="group"
        aria-label="ER capacity status"
        className="mt-4 grid grid-cols-3 gap-2.5"
      >
        {(
          [
            {
              value: "GREEN",
              label: "GREEN",
              sub: "Ready (+0m)",
              active: "border-[#059669] bg-[#ECFDF5] text-[#065F46]",
              dot: "bg-[#059669]",
            },
            {
              value: "AMBER",
              label: "AMBER",
              sub: "Congested (+12m)",
              active: "border-[#D97706] bg-[#FFFBEB] text-[#92400E]",
              dot: "bg-[#D97706]",
            },
            {
              value: "RED",
              label: "RED",
              sub: "Diversion (+35m)",
              active: "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]",
              dot: "bg-[#DC2626]",
            },
          ] as Array<{
            value: ErCapacityStatus;
            label: string;
            sub: string;
            active: string;
            dot: string;
          }>
        ).map((opt) => {
          const isSelected = live.status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={saving}
              onClick={() => commit({ status: opt.value })}
              className={`prana-press flex min-h-[72px] flex-col items-center justify-center rounded-2xl border p-3 text-center ${
                isSelected
                  ? `${opt.active} shadow-sm`
                  : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] hover:border-[#D4D4D8]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                {opt.label}
              </div>
              <div className="font-mono-data mt-1 text-[10px] opacity-80">
                {opt.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Resource Readiness Toggles + Trauma Beds */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => commit({ ctOperational: !live.ctOperational })}
          className={`prana-press flex items-center justify-between rounded-xl border p-3 text-left ${
            live.ctOperational
              ? "border-[#059669]/30 bg-[#ECFDF5]"
              : "border-[#DC2626]/30 bg-[#FEF2F2]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Scan
              className={`h-4 w-4 ${
                live.ctOperational ? "text-[#059669]" : "text-[#DC2626]"
              }`}
              strokeWidth={1.75}
            />
            <div>
              <div className="text-xs font-semibold text-[#09090B]">
                24x7 CT Scanner
              </div>
              <div className="text-[11px] text-[#52525B]">
                {live.ctOperational ? "Operational" : "Offline / Unavailable"}
              </div>
            </div>
          </div>
          <span
            className={`font-mono-data rounded-md px-2 py-0.5 text-[10px] font-semibold ${
              live.ctOperational
                ? "bg-[#059669] text-[#FFFFFF]"
                : "bg-[#DC2626] text-[#FFFFFF]"
            }`}
          >
            {live.ctOperational ? "ON" : "OFF"}
          </span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => commit({ bloodBankReady: !live.bloodBankReady })}
          className={`prana-press flex items-center justify-between rounded-xl border p-3 text-left ${
            live.bloodBankReady
              ? "border-[#059669]/30 bg-[#ECFDF5]"
              : "border-[#DC2626]/30 bg-[#FEF2F2]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Droplets
              className={`h-4 w-4 ${
                live.bloodBankReady ? "text-[#059669]" : "text-[#DC2626]"
              }`}
              strokeWidth={1.75}
            />
            <div>
              <div className="text-xs font-semibold text-[#09090B]">
                Blood Bank Stock
              </div>
              <div className="text-[11px] text-[#52525B]">
                {live.bloodBankReady ? "Ready (MTP)" : "Unavailable"}
              </div>
            </div>
          </div>
          <span
            className={`font-mono-data rounded-md px-2 py-0.5 text-[10px] font-semibold ${
              live.bloodBankReady
                ? "bg-[#059669] text-[#FFFFFF]"
                : "bg-[#DC2626] text-[#FFFFFF]"
            }`}
          >
            {live.bloodBankReady ? "ON" : "OFF"}
          </span>
        </button>

        <div className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
            <div>
              <div className="text-xs font-semibold text-[#09090B]">
                Trauma Beds
              </div>
              <div className="text-[10px] text-[#52525B]">
                of {hospital.totalTraumaBeds} total
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease available trauma beds"
              onClick={() =>
                commit({
                  availableTraumaBeds: Math.max(0, live.availableTraumaBeds - 1),
                })
              }
              className="prana-press flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4D4D8] bg-[#FFFFFF] text-[#09090B]"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <span className="font-mono-data w-6 text-center text-sm font-semibold text-[#09090B]">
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
              className="prana-press flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4D4D8] bg-[#FFFFFF] text-[#09090B]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
