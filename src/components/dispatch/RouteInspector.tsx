"use client";

import {
  Ambulance,
  CloudRain,
  Moon,
  Send,
  ShieldCheck,
  Sun,
} from "lucide-react";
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

  return (
    <aside className="prana-card-light flex h-full flex-col overflow-hidden">
      <div className="border-b border-[#E4E4E7] px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#09090B]">
            Survival Router
          </h2>
          <span className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 font-mono-data text-[10px] font-medium text-[#52525B]">
            {routing.traumaProfile}
          </span>
        </div>

        {/* Live Environment Toggles */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              onEnvironmentChange({
                ...environment,
                timeOfDay: isNight ? "DAY" : "NIGHT",
              })
            }
            className={`prana-press inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium ${
              isNight
                ? "border-[#09090B] bg-[#09090B] text-[#FAFAFA]"
                : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]"
            }`}
          >
            {isNight ? (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>Night (x1.15)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onEnvironmentChange({
                ...environment,
                weather: isRain ? "CLEAR" : "MONSOON_RAIN",
              })
            }
            className={`prana-press inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium ${
              isRain
                ? "border-[#2563EB] bg-[#2563EB] text-[#FFFFFF]"
                : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]"
            }`}
          >
            <CloudRain className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Rain (x1.35)</span>
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {/* Comparison Card: Naive vs Optimal */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#B45309]">
              Naive Nearest
            </div>
            <div className="mt-0.5 truncate text-xs font-semibold text-[#09090B]">
              {naiveNearest.hospital.shortName}
            </div>
            <div className="font-mono-data mt-1.5 text-lg font-semibold text-[#B45309]">
              {naiveNearest.tDefMin.toFixed(1)}m
            </div>
            <div className="font-mono-data text-[10px] text-[#78350F]">
              S {(naiveNearest.survivalScore * 100).toFixed(1)}%
              {naiveNearest.transferPenaltyMin > 0
                ? ` | +${naiveNearest.transferPenaltyMin}m xfer`
                : ""}
            </div>
          </div>

          <div className="rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#1D4ED8]">
              PranaTPL Optimal
            </div>
            <div className="mt-0.5 truncate text-xs font-semibold text-[#09090B]">
              {optimal.hospital.shortName}
            </div>
            <div className="font-mono-data mt-1.5 text-lg font-semibold text-[#1D4ED8]">
              {optimal.tDefMin.toFixed(1)}m
            </div>
            <div className="font-mono-data text-[10px] text-[#1E3A8A]">
              S {(optimal.survivalScore * 100).toFixed(1)}% | TPL{" "}
              {optimal.hospital.tplScore.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Delta Metrics */}
        <div className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2">
          <div>
            <div className="text-[10px] uppercase tracking-[0.04em] text-[#52525B]">
              Minutes Saved
            </div>
            <div className="font-mono-data text-sm font-semibold text-[#059669]">
              {routing.minutesSaved >= 0 ? "+" : ""}
              {routing.minutesSaved.toFixed(1)} min
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-[0.04em] text-[#52525B]">
              Survival Ratio
            </div>
            <div className="font-mono-data text-sm font-semibold text-[#09090B]">
              {routing.survivalGainRatio.toFixed(2)}x
            </div>
          </div>
        </div>

        {/* PM-RAHAT & AIS-125 Assignment */}
        <div className="rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#09090B]">
              <Ambulance className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
              {routing.ambulanceLabel}
            </div>
            {optimal.hospital.pmRahatEmpaneled && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#059669]/25 bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#047857]">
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
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#52525B]">
            NH-16 Ranked Facilities
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#E4E4E7]">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[10px] text-[#52525B]">
                <tr>
                  <th className="px-2 py-1.5 font-medium">Facility</th>
                  <th className="px-1.5 py-1.5 font-medium text-right">Drive</th>
                  <th className="px-1.5 py-1.5 font-medium text-right">Queue</th>
                  <th className="px-1.5 py-1.5 font-medium text-right">Xfer</th>
                  <th className="px-2 py-1.5 font-medium text-right">S</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5] bg-[#FFFFFF]">
                {routing.rankedHospitals.map((row, idx) => (
                  <tr
                    key={row.hospital.id}
                    className={idx === 0 ? "bg-[#EFF6FF]/60" : ""}
                  >
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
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
                    <td className="font-mono-data px-1.5 py-1.5 text-right text-[#52525B]">
                      {row.effectiveDriveMin.toFixed(0)}m
                    </td>
                    <td className="font-mono-data px-1.5 py-1.5 text-right text-[#52525B]">
                      {row.totalQueueMin}m
                    </td>
                    <td
                      className={`font-mono-data px-1.5 py-1.5 text-right ${
                        row.transferPenaltyMin > 0
                          ? "font-semibold text-[#DC2626]"
                          : "text-[#71717A]"
                      }`}
                    >
                      {row.transferPenaltyMin > 0
                        ? `+${row.transferPenaltyMin}`
                        : "0"}
                    </td>
                    <td className="font-mono-data px-2 py-1.5 text-right font-semibold text-[#09090B]">
                      {(row.survivalScore * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Primary Dispatch CTA */}
      <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] p-3">
        <button
          type="button"
          disabled={dispatching}
          onClick={onDispatch}
          className="prana-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
          {dispatching
            ? "Transmitting Pre-Alert..."
            : "Dispatch Unit & Send ER Pre-Alert"}
        </button>
        {dispatchedHospitalName && (
          <p className="mt-1.5 text-center text-[11px] font-medium text-[#059669]">
            Pre-alert live on {dispatchedHospitalName} ER Console
          </p>
        )}
      </div>
    </aside>
  );
}
