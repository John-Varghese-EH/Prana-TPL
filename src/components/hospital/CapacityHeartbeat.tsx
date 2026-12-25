"use client";

import { Activity, Droplets, Minus, Plus, Scan } from "lucide-react";
import { GlassSegmentedControl } from "@/components/controls/GlassSegmentedControl";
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

      {/* ER capacity optical segmented switch */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-[#F7F7FA] px-4 py-3">
        <div>
          <div className="text-xs font-semibold text-[#09090B]">
            ER Capacity Status
          </div>
          <div className="font-mono-data mt-0.5 text-[11px] text-[#52525B]">
            {live.status === "GREEN"
              ? "Ready (+0 min queue)"
              : live.status === "AMBER"
              ? "Congested (+12 min queue)"
              : "Diversion (+35 min queue)"}
          </div>
        </div>
        <GlassSegmentedControl
          ariaLabel="ER capacity status"
          height={38}
          value={live.status}
          onChange={(val) => commit({ status: val as ErCapacityStatus })}
          options={[
            { value: "GREEN", label: "GREEN" },
            { value: "AMBER", label: "AMBER" },
            { value: "RED", label: "RED" },
          ]}
        />
      </div>

      {/* Resource Readiness Switches + Trauma Beds */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className={`flex items-center justify-between rounded-2xl border p-3 ${
            live.ctOperational
              ? "border-[#059669]/25 bg-[#ECFDF5]/70"
              : "border-[#DC2626]/25 bg-[#FEF2F2]/70"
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
                {live.ctOperational ? "Operational" : "Offline"}
              </div>
            </div>
          </div>
          <TactileSwitch
            checked={live.ctOperational}
            disabled={saving}
            onCheckedChange={(checked) => commit({ ctOperational: checked })}
            ariaLabel="Toggle 24x7 CT scanner status"
            accent="emerald"
            variant="light"
          />
        </div>

        <div
          className={`flex items-center justify-between rounded-2xl border p-3 ${
            live.bloodBankReady
              ? "border-[#059669]/25 bg-[#ECFDF5]/70"
              : "border-[#DC2626]/25 bg-[#FEF2F2]/70"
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
          <TactileSwitch
            checked={live.bloodBankReady}
            disabled={saving}
            onCheckedChange={(checked) => commit({ bloodBankReady: checked })}
            ariaLabel="Toggle blood bank readiness"
            accent="emerald"
            variant="light"
          />
        </div>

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

      {/* Live Trauma Bed Availability Bar */}
      <div className="mt-4 rounded-2xl border border-black/[0.06] bg-[#F7F7FA] px-3.5 py-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-medium text-[#52525B]">Trauma Bed Readiness</span>
          <span className="font-mono-data font-semibold text-[#09090B]">
            {live.availableTraumaBeds} / {hospital.totalTraumaBeds} beds open (
            {Math.round((live.availableTraumaBeds / Math.max(1, hospital.totalTraumaBeds)) * 100)}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.07]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              live.status === "RED"
                ? "bg-[#DC2626]"
                : live.status === "AMBER"
                ? "bg-[#D97706]"
                : "bg-[#059669]"
            }`}
            style={{
              width: `${Math.min(
                100,
                (live.availableTraumaBeds / Math.max(1, hospital.totalTraumaBeds)) * 100
              )}%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}
