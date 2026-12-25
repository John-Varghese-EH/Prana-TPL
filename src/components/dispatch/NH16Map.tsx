"use client";

import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { useTheme } from "@/components/controls/ThemeProvider";
import type { EvaluatedHospital, OsrmRouteResult } from "@/lib/types/domain";

interface NH16MapProps {
  crashLat: number;
  crashLon: number;
  rankedHospitals: EvaluatedHospital[];
  naiveId: string;
  optimalId: string;
  naiveRoute: OsrmRouteResult | null;
  optimalRoute: OsrmRouteResult | null;
}

function MapViewportSync({
  crashLat,
  crashLon,
  optimalLat,
  optimalLon,
}: {
  crashLat: number;
  crashLon: number;
  optimalLat: number;
  optimalLon: number;
}) {
  const map = useMap();

  useEffect(() => {
    const bounds: [[number, number], [number, number]] = [
      [Math.min(crashLat, optimalLat) - 0.03, Math.min(crashLon, optimalLon) - 0.03],
      [Math.max(crashLat, optimalLat) + 0.03, Math.max(crashLon, optimalLon) + 0.03],
    ];
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }, [map, crashLat, crashLon, optimalLat, optimalLon]);

  return null;
}

export default function NH16Map({
  crashLat,
  crashLon,
  rankedHospitals,
  naiveId,
  optimalId,
  naiveRoute,
  optimalRoute,
}: NH16MapProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const optimalEntry = rankedHospitals.find((h) => h.hospital.id === optimalId);
  const naiveEntry = rankedHospitals.find((h) => h.hospital.id === naiveId);

  const naiveLine: [number, number][] =
    naiveRoute?.geometry ??
    (naiveEntry
      ? [
          [crashLat, crashLon],
          [naiveEntry.hospital.lat, naiveEntry.hospital.lon],
        ]
      : []);

  const optimalLine: [number, number][] =
    optimalRoute?.geometry ??
    (optimalEntry
      ? [
          [crashLat, crashLon],
          [optimalEntry.hospital.lat, optimalEntry.hospital.lon],
        ]
      : []);

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-[14px] border border-[#E4E4E7]">
      <MapContainer
        center={[20.22, 85.75]}
        zoom={11}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          key={isDark ? "dark" : "light"}
          attribution='&copy; OpenStreetMap contributors &copy; CARTO'
          url={
            isDark
              ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          }
        />

        {optimalEntry && (
          <MapViewportSync
            crashLat={crashLat}
            crashLon={crashLon}
            optimalLat={optimalEntry.hospital.lat}
            optimalLon={optimalEntry.hospital.lon}
          />
        )}

        {/* Naive Nearest Route (Dashed Amber) */}
        {naiveLine.length > 1 && naiveId !== optimalId && (
          <Polyline
            positions={naiveLine}
            pathOptions={{
              color: "#D97706",
              weight: 3.5,
              opacity: 0.9,
              dashArray: "8 8",
            }}
          />
        )}

        {/* PranaTPL Optimal Route (Solid Medical Blue) */}
        {optimalLine.length > 1 && (
          <Polyline
            positions={optimalLine}
            pathOptions={{
              color: "#2563EB",
              weight: 5,
              opacity: 0.95,
            }}
          />
        )}

        {/* Active Crash Pin */}
        <CircleMarker
          center={[crashLat, crashLon]}
          radius={9}
          pathOptions={{
            color: "#FFFFFF",
            weight: 2.5,
            fillColor: "#DC2626",
            fillOpacity: 1,
          }}
        >
          <Tooltip direction="top" offset={[0, -8]} permanent>
            <span className="font-mono-data text-[10px] font-semibold text-[#DC2626]">
              INCIDENT SITE
            </span>
          </Tooltip>
          <Popup>
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-[#09090B]">Active Crash Location</div>
              <div className="font-mono-data text-[11px] text-[#52525B]">
                {crashLat.toFixed(5)}, {crashLon.toFixed(5)}
              </div>
            </div>
          </Popup>
        </CircleMarker>

        {/* NH-16 Hospitals */}
        {rankedHospitals.map((entry) => {
          const { hospital } = entry;
          const isOptimal = hospital.id === optimalId;
          const isNaive = hospital.id === naiveId;
          const statusColor =
            hospital.liveStatus.status === "RED"
              ? "#DC2626"
              : hospital.liveStatus.status === "AMBER"
              ? "#D97706"
              : "#059669";

          return (
            <CircleMarker
              key={hospital.id}
              center={[hospital.lat, hospital.lon]}
              radius={isOptimal ? 10 : isNaive ? 8 : 6.5}
              pathOptions={{
                color: isOptimal ? "#2563EB" : isNaive ? "#D97706" : "#FFFFFF",
                weight: isOptimal ? 3 : 2,
                fillColor: statusColor,
                fillOpacity: 0.95,
              }}
            >
              {(isOptimal || isNaive) && (
                <Tooltip direction="right" offset={[10, 0]} permanent>
                  <div className="leading-tight">
                    <div className="text-[10px] font-semibold text-[#09090B]">
                      {hospital.shortName}
                    </div>
                    <div className="font-mono-data text-[9px] text-[#52525B]">
                      {isOptimal ? "OPTIMAL" : "NEAREST"} | TPL {hospital.tplScore.toFixed(2)}
                    </div>
                  </div>
                </Tooltip>
              )}
              <Popup>
                <div className="min-w-[190px] space-y-1 text-xs">
                  <div className="font-semibold text-[#09090B]">{hospital.name}</div>
                  <div className="text-[11px] text-[#52525B]">{hospital.level}</div>
                  <div className="grid grid-cols-2 gap-1 pt-1 font-mono-data text-[10px]">
                    <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5">
                      TPL {hospital.tplScore.toFixed(2)}
                    </span>
                    <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5">
                      ER {hospital.liveStatus.status}
                    </span>
                    <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5">
                      S {(entry.survivalScore * 100).toFixed(1)}%
                    </span>
                    <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5">
                      T_def {entry.tDefMin.toFixed(1)}m
                    </span>
                  </div>
                  <div className="pt-1 text-[10px] text-[#52525B]">
                    CT: {hospital.liveStatus.ctOperational ? "Ready" : "Offline"} | Blood:{" "}
                    {hospital.liveStatus.bloodBankReady ? "Ready" : "No"} | Neuro:{" "}
                    {hospital.hasNeurosurgery ? "Yes" : "No"}
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Clean Legend Overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF]/90 px-3 py-1.5 text-[11px] font-medium text-[#09090B] backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#2563EB]" />
          PranaTPL Optimal ({optimalRoute?.source === "OSRM_LIVE" ? "OSRM" : "Fallback"})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-[#D97706]" />
          Naive Nearest
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#059669]" /> Green
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#D97706]" /> Amber
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> Red
        </span>
      </div>
    </div>
  );
}
