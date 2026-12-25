"use client";

import { useEffect, useState } from "react";
import {
  Ambulance,
  CloudRain,
  Lock,
  Moon,
  Send,
  ShieldCheck,
  Sun,
  Unlock,
} from "lucide-react";
import { TactileSwitch } from "@/components/controls/TactileSwitch";
import type {
  PickupLegResult,
  RoutingEnvironment,
  SurvivalRoutingResult,
} from "@/lib/types/domain";

interface RouteInspectorProps {
  routing: SurvivalRoutingResult;
  environment: RoutingEnvironment;
  onEnvironmentChange: (next: RoutingEnvironment) => void;
  simulatePickup?: boolean;
  onToggleSimulatePickup?: (checked: boolean) => void;
  pickupLeg?: PickupLegResult | null;
  onDispatch: () => void;
  dispatching: boolean;
  dispatchedHospitalName?: string;
}

const PROFILE_SHORT_LABELS: Record<string, string> = {
  HEAD_NEURO: "Head Injury",
  HEMORRHAGE: "Heavy Bleed",
  MODERATE: "Moderate",
};

export function RouteInspector({
  routing,
  environment,
  onEnvironmentChange,
  simulatePickup = false,
  onToggleSimulatePickup,
  pickupLeg = null,
  onDispatch,
  dispatching,
  dispatchedHospitalName,
}: RouteInspectorProps) {
  const { naiveNearest, optimal } = routing;
  const isNight = environment.timeOfDay === "NIGHT";
  const isRain = environment.weather === "MONSOON_RAIN";
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 6000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <aside className="flex h-full flex-col overflow-hidden border-t border-[#27272A] bg-[#111113] lg:border-l lg:border-t-0">
      {/* Header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#27272A] px-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
          Best Hospital Match
        </h2>
        <span className="rounded-md border border-[#27272A] bg-[#18181B] px-2 py-0.5 text-[10px] font-medium text-[#D4D4D8]">
          {PROFILE_SHORT_LABELS[routing.traumaProfile] ?? routing.traumaProfileLabel}
        </span>
      </div>

      {/* Scrollable Body with hairline dividers */}
      <div className="flex-1 divide-y divide-[#27272A] overflow-y-auto">
        {/* Top Metrics */}
        <div className="grid grid-cols-2 divide-x divide-[#27272A]">
          <div className="p-4">
            <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Time Saved
            </div>
            <div className="font-mono-data mt-1 text-[28px] font-semibold leading-none tracking-tight tabular-nums text-[#FAFAFA]">
              {routing.minutesSaved >= 0 ? "+" : ""}
              {routing.minutesSaved.toFixed(1)}
              <span className="ml-1 text-xs font-normal text-[#71717A]">min</span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
              Modeled Odds
            </div>
            <div className="font-mono-data mt-1 text-[28px] font-semibold leading-none tracking-tight tabular-nums text-[#FAFAFA]">
              {routing.survivalGainRatio.toFixed(2)}
              <span className="ml-0.5 text-xs font-normal text-[#71717A]">x</span>
            </div>
          </div>
        </div>
        <div className="space-y-1.5 px-4 py-2.5 font-mono-data text-[10px] leading-snug text-[#71717A]">
          <div>
            {pickupLeg
              ? "Heuristic readiness index including simulated 108 pickup (t_pickup). Production joins live AIS-140 GPS feeds."
              : "Heuristic readiness index (Crash to Hospital). Toggle Simulate 108 Pickup below to include t_pickup."}
          </div>
          <div className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 text-[9.5px] tabular-nums text-[#D4D4D8]">
            {pickupLeg ? (
              <>
                <span className="text-[#10B981]">t_pickup {pickupLeg.effectivePickupMin.toFixed(1)}m</span>
                {" + t_drive "}
                {optimal.effectiveDriveMin.toFixed(1)}m
                {" + t_queue "}
                {optimal.totalQueueMin}m
                {" + Δt_transfer "}
                {optimal.transferPenaltyMin}m
                {" = "}
                <strong className="text-[#FAFAFA]">{optimal.tDefMin.toFixed(1)}m</strong>
              </>
            ) : (
              <>
                {"t_drive "}
                {optimal.effectiveDriveMin.toFixed(1)}m
                {" + t_queue "}
                {optimal.totalQueueMin}m
                {" + Δt_transfer "}
                {optimal.transferPenaltyMin}m
                {" = "}
                <strong className="text-[#FAFAFA]">{optimal.tDefMin.toFixed(1)}m</strong>
                <span className="text-[#52525B]"> (t_pickup excluded)</span>
              </>
            )}
          </div>
        </div>

        {/* Precision 4px Comparison Bars */}
        <div className="space-y-3 p-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="text-[#A1A1AA]">
                Naive · {naiveNearest.hospital.shortName} ({naiveNearest.tDefMin.toFixed(0)}m)
              </span>
              <span className="font-mono-data tabular-nums text-[#D97706]">
                {(naiveNearest.survivalScore * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-sm bg-[#27272A]">
              <div
                className="h-full bg-[#D97706] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(4, naiveNearest.survivalScore * 100))}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#FAFAFA]">
                Optimal · {optimal.hospital.shortName} ({optimal.tDefMin.toFixed(0)}m)
              </span>
              <span className="font-mono-data font-semibold tabular-nums text-[#FAFAFA]">
                {(optimal.survivalScore * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-sm bg-[#27272A]">
              <div
                className="h-full bg-[#3B82F6] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(4, optimal.survivalScore * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Environment Multipliers */}
        <div className="divide-y divide-[#27272A]">
          <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 font-mono-data text-[10px]">
            <span className="rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 text-[#D4D4D8]">
              {isRain ? "Monsoon Rain 1.35x" : "Clear 1.0x"}
            </span>
            <span className="rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 text-[#D4D4D8]">
              {isNight ? "Night 1.15x" : "Day 1.0x"}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs text-[#D4D4D8]">
              {isNight ? (
                <Moon className="h-3.5 w-3.5 text-[#FAFAFA]" strokeWidth={1.75} />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
              )}
              <span>Night Driving</span>
              <span className="font-mono-data text-[10px] text-[#52525B]">x1.15</span>
            </div>
            <TactileSwitch
              checked={isNight}
              onCheckedChange={(checked) =>
                onEnvironmentChange({
                  ...environment,
                  timeOfDay: checked ? "NIGHT" : "DAY",
                })
              }
              ariaLabel="Toggle night driving multiplier"
              accent="amber"
            />
          </div>

          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs text-[#D4D4D8]">
              <CloudRain
                className={`h-3.5 w-3.5 ${isRain ? "text-[#3B82F6]" : "text-[#71717A]"}`}
                strokeWidth={1.75}
              />
              <span>Monsoon Rain</span>
              <span className="font-mono-data text-[10px] text-[#52525B]">x1.35</span>
            </div>
            <TactileSwitch
              checked={isRain}
              onCheckedChange={(checked) =>
                onEnvironmentChange({
                  ...environment,
                  weather: checked ? "MONSOON_RAIN" : "CLEAR",
                })
              }
              ariaLabel="Toggle monsoon rain multiplier"
              accent="blue"
            />
          </div>

          {onToggleSimulatePickup && (
            <div className="px-4 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2 text-xs text-[#D4D4D8]">
                  <Ambulance
                    className={`h-3.5 w-3.5 shrink-0 ${
                      simulatePickup ? "text-[#10B981]" : "text-[#71717A]"
                    }`}
                    strokeWidth={1.75}
                  />
                  <span className="truncate">Simulate 108 Pickup</span>
                  <span className="shrink-0 rounded border border-[#27272A] bg-[#18181B] px-1 py-0.5 font-mono-data text-[9px] text-[#71717A]">
                    SIM
                  </span>
                </div>
                <TactileSwitch
                  checked={simulatePickup}
                  onCheckedChange={onToggleSimulatePickup}
                  ariaLabel="Toggle simulated 108 ambulance base pickup time"
                  accent="blue"
                />
              </div>
              {pickupLeg && (
                <div className="mt-1.5 space-y-0.5 font-mono-data text-[10px] tabular-nums text-[#A1A1AA]">
                  <div>
                    {pickupLeg.base.shortLabel} ({pickupLeg.distanceKm.toFixed(1)} km) ·{" "}
                    <span className="text-[#10B981]">
                      t_pickup {pickupLeg.effectivePickupMin.toFixed(1)}m
                    </span>
                  </div>
                  <div className="text-[9.5px] text-[#52525B]">
                    Adds real Golden Hour decay; hospital delta stays unchanged.
                  </div>
                  {!pickupLeg.tierMatched && (
                    <div className="text-[9.5px] text-[#FCD34D]">
                      Nearest staging base is a lower tier; fallback shown.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Ambulance & PM-RAHAT */}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#FAFAFA]">
              <Ambulance className="h-3.5 w-3.5 shrink-0 text-[#71717A]" strokeWidth={1.75} />
              <span className="truncate">{routing.ambulanceLabel}</span>
            </div>
            {optimal.hospital.pmRahatEmpaneled && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 font-mono-data text-[9px] text-[#10B981]">
                <ShieldCheck className="h-2.5 w-2.5 shrink-0" strokeWidth={1.75} />
                PM-RAHAT
              </span>
            )}
          </div>
          {routing.dispatchMfrTag && (
            <div className="mt-1.5 inline-flex items-center rounded border border-[#D97706]/40 bg-[#D97706]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FCD34D]">
              Send Bike First-Responder Ahead (Long Rain ETA)
            </div>
          )}
          <p className="mt-1 text-[11px] leading-snug text-[#71717A]">
            {routing.ambulanceReason}
          </p>
        </div>

        {/* Ranked Facility Table */}
        <div>
          <div className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.06em] text-[#71717A]">
            Ranked Facilities
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="border-y border-[#27272A] bg-[#09090B] font-mono-data text-[9px] uppercase text-[#52525B]">
                <tr>
                  <th className="px-4 py-1.5 font-medium">Facility</th>
                  <th className="px-1.5 py-1.5 text-right font-medium">Drive</th>
                  <th className="px-1.5 py-1.5 text-right font-medium">Wait</th>
                  <th className="px-1.5 py-1.5 text-right font-medium">Transfer</th>
                  <th className="px-4 py-1.5 text-right font-medium">Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {routing.rankedHospitals.map((row, idx) => (
                  <tr
                    key={row.hospital.id}
                    className={idx === 0 ? "bg-[#18181B]" : ""}
                  >
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            row.hospital.liveStatus.status === "RED"
                              ? "bg-[#EF4444]"
                              : row.hospital.liveStatus.status === "AMBER"
                              ? "bg-[#D97706]"
                              : "bg-[#10B981]"
                          }`}
                        />
                        <span className="truncate font-medium text-[#FAFAFA]">
                          {row.hospital.shortName}
                        </span>
                        {row.isHeartbeatStale && (
                          <span
                            title="Heartbeat exceeds 30 minutes. Confidence dampened toward baseline TPL."
                            className="shrink-0 rounded border border-[#D97706]/40 bg-[#D97706]/15 px-1 py-0.5 font-mono-data text-[8.5px] font-semibold text-[#FCD34D]"
                          >
                            STALE
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="font-mono-data px-1.5 py-2 text-right tabular-nums text-[#A1A1AA]">
                      {row.effectiveDriveMin.toFixed(0)}m
                    </td>
                    <td className="font-mono-data px-1.5 py-2 text-right tabular-nums text-[#71717A]">
                      {row.totalQueueMin}m
                    </td>
                    <td
                      className={`font-mono-data px-1.5 py-2 text-right tabular-nums ${
                        row.transferPenaltyMin > 0
                          ? "text-[#EF4444]"
                          : "text-[#52525B]"
                      }`}
                    >
                      {row.transferPenaltyMin > 0
                        ? `+${row.transferPenaltyMin}`
                        : "0"}
                    </td>
                    <td className="font-mono-data px-4 py-2 text-right font-semibold tabular-nums text-[#FAFAFA]">
                      {(row.survivalScore * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* High-Contrast Solid White Arm Dispatch CTA */}
      <div className="border-t border-[#27272A] bg-[#09090B] p-3.5">
        {!armed ? (
          <button
            type="button"
            disabled={dispatching}
            onClick={() => setArmed(true)}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#FFFFFF] px-4 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7] disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
            Arm Dispatch to {optimal.hospital.shortName}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setArmed(false)}
              className="flex h-10 items-center justify-center rounded-md border border-[#27272A] bg-[#18181B] px-3.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={dispatching}
              onClick={() => {
                setArmed(false);
                onDispatch();
              }}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-[#EF4444] px-4 text-xs font-semibold text-[#FAFAFA] transition-colors hover:bg-[#DC2626] disabled:opacity-60"
            >
              <Unlock className="h-3.5 w-3.5" strokeWidth={1.75} />
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              {dispatching ? "Transmitting..." : "Confirm Dispatch & Alert ER"}
            </button>
          </div>
        )}
        {dispatchedHospitalName && (
          <p className="mt-2 text-center font-mono-data text-[10px] text-[#10B981]">
            Pre-alert live on {dispatchedHospitalName} ER Console
          </p>
        )}
      </div>
    </aside>
  );
}
