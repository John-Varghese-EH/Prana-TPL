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
  RoutingEnvironment,
  SurvivalRoutingResult,
} from "@/lib/types/domain";

interface RouteInspectorProps {
  routing: SurvivalRoutingResult;
  environment: RoutingEnvironment;
  onEnvironmentChange: (next: RoutingEnvironment) => void;
  onDispatch: () => void;
  dispatching: boolean;
  dispatchedHospitalName?: string;
}

export function RouteInspector({
  routing,
  environment,
  onEnvironmentChange,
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
    <aside className="prana-card-light flex h-full flex-col overflow-hidden">
      <div className="border-b border-black/[0.06] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[#09090B]">
            Survival Router
          </h2>
          <span className="rounded-full border border-black/[0.06] bg-[#F7F7FA] px-2.5 py-0.5 font-mono-data text-[10px] font-medium text-[#52525B]">
            {routing.traumaProfile}
          </span>
        </div>

        {/* Live Environment Switches */}
        <div className="mt-3 space-y-2 rounded-2xl border border-black/[0.06] bg-[#F7F7FA] p-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#09090B]">
              {isNight ? (
                <Moon className="h-3.5 w-3.5 text-[#09090B]" strokeWidth={1.75} />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#D97706]" strokeWidth={1.75} />
              )}
              <span>Night Driving</span>
              <span className="font-mono-data text-[10px] text-[#71717A]">x1.15</span>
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
              variant="light"
            />
          </div>

          <div className="h-px bg-black/[0.06]" />

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#09090B]">
              <CloudRain
                className={`h-3.5 w-3.5 ${isRain ? "text-[#2563EB]" : "text-[#71717A]"}`}
                strokeWidth={1.75}
              />
              <span>Monsoon Rain</span>
              <span className="font-mono-data text-[10px] text-[#71717A]">x1.35</span>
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
              variant="light"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
        {/* Visual Outcome Hero Card */}
        <div className="rounded-2xl border border-black/[0.06] bg-[#F7F7FA] p-3.5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#71717A]">
                Time Saved to Definitive Care
              </div>
              <div className="font-mono-data mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#059669]">
                {routing.minutesSaved >= 0 ? "+" : ""}
                {routing.minutesSaved.toFixed(1)} min
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#71717A]">
                Survival Gain
              </div>
              <div className="font-mono-data text-lg font-semibold text-[#09090B]">
                {routing.survivalGainRatio.toFixed(2)}x
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="font-medium text-[#78350F]">
                  Naive: {naiveNearest.hospital.shortName} ({naiveNearest.tDefMin.toFixed(0)}m)
                </span>
                <span className="font-mono-data font-semibold text-[#B45309]">
                  {(naiveNearest.survivalScore * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.07]">
                <div
                  className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(4, naiveNearest.survivalScore * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="font-semibold text-[#09090B]">
                  Optimal: {optimal.hospital.shortName} ({optimal.tDefMin.toFixed(0)}m)
                </span>
                <span className="font-mono-data font-semibold text-[#2563EB]">
                  {(optimal.survivalScore * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.07]">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(4, optimal.survivalScore * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* PM-RAHAT & AIS-125 Assignment */}
        <div className="rounded-2xl border border-black/[0.07] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#09090B]">
              <Ambulance className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
              {routing.ambulanceLabel}
            </div>
            {optimal.hospital.pmRahatEmpaneled && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/25 bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                PM-RAHAT
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#52525B]">
            {routing.ambulanceReason}
          </p>
        </div>

        {/* Ranked Facility Table */}
        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[#71717A]">
            Ranked Facilities (Capability-Weighted)
          </div>
          <div className="overflow-x-auto rounded-2xl border border-black/[0.07]">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-black/[0.06] bg-[#F7F7FA] text-[10px] text-[#52525B]">
                <tr>
                  <th className="px-2.5 py-2 font-medium">Facility</th>
                  <th className="px-1.5 py-2 font-medium text-right">Drive</th>
                  <th className="px-1.5 py-2 font-medium text-right">Q</th>
                  <th className="px-1.5 py-2 font-medium text-right">Xfer</th>
                  <th className="px-2.5 py-2 font-medium text-right">S</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.045] bg-white">
                {routing.rankedHospitals.map((row, idx) => (
                  <tr
                    key={row.hospital.id}
                    className={idx === 0 ? "bg-[#EFF6FF]/75" : ""}
                  >
                    <td className="px-2.5 py-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            row.hospital.liveStatus.status === "RED"
                              ? "bg-[#DC2626]"
                              : row.hospital.liveStatus.status === "AMBER"
                              ? "bg-[#D97706]"
                              : "bg-[#059669]"
                          }`}
                        />
                        <span className="truncate font-medium text-[#09090B]">
                          {row.hospital.shortName}
                        </span>
                      </div>
                    </td>
                    <td className="font-mono-data px-1.5 py-2 text-right text-[#52525B]">
                      {row.effectiveDriveMin.toFixed(0)}m
                    </td>
                    <td className="font-mono-data px-1.5 py-2 text-right text-[#52525B]">
                      {row.totalQueueMin}m
                    </td>
                    <td
                      className={`font-mono-data px-1.5 py-2 text-right ${
                        row.transferPenaltyMin > 0
                          ? "font-semibold text-[#DC2626]"
                          : "text-[#71717A]"
                      }`}
                    >
                      {row.transferPenaltyMin > 0
                        ? `+${row.transferPenaltyMin}`
                        : "0"}
                    </td>
                    <td className="font-mono-data px-2.5 py-2 text-right font-semibold text-[#09090B]">
                      {(row.survivalScore * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Human-in-the-loop Dispatch Lock & CTA */}
      <div className="border-t border-black/[0.06] bg-[#F7F7FA] p-3.5">
        {!armed ? (
          <button
            type="button"
            disabled={dispatching}
            onClick={() => setArmed(true)}
            className="prana-press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
            Arm Dispatch to {optimal.hospital.shortName}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setArmed(false)}
              className="prana-press flex min-h-[46px] items-center justify-center rounded-full border border-black/[0.12] bg-white px-4 text-xs font-semibold text-[#52525B]"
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
              className="prana-press flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#DC2626] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#B91C1C] disabled:opacity-60"
            >
              <Unlock className="h-3.5 w-3.5" strokeWidth={1.75} />
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              {dispatching ? "Transmitting..." : "Confirm Dispatch & Alert ER"}
            </button>
          </div>
        )}
        {dispatchedHospitalName && (
          <p className="mt-1.5 text-center text-[11px] font-medium text-[#059669]">
            Pre-alert live on {dispatchedHospitalName} ER Console
          </p>
        )}
      </div>
    </aside>
  );
}
