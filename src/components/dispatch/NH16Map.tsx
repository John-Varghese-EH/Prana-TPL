"use client";

import { useEffect, useState } from "react";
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
import type {
  EvaluatedHospital,
  OsrmRouteResult,
  PickupLegResult,
} from "@/lib/types/domain";

interface NH16MapProps {
  crashLat: number;
  crashLon: number;
  rankedHospitals: EvaluatedHospital[];
  naiveId: string;
  optimalId: string;
  naiveRoute: OsrmRouteResult | null;
  optimalRoute: OsrmRouteResult | null;
  pickupLeg?: PickupLegResult | null;
}

function MapViewportSync({
  crashLat,
  crashLon,
  optimalLat,
  optimalLon,
  pickupLat,
  pickupLon,
}: {
  crashLat: number;
  crashLon: number;
  optimalLat: number;
  optimalLon: number;
  pickupLat?: number;
  pickupLon?: number;
}) {
  const map = useMap();

  useEffect(() => {
    const lats = [crashLat, optimalLat];
    const lons = [crashLon, optimalLon];
    if (pickupLat !== undefined && pickupLon !== undefined) {
      lats.push(pickupLat);
      lons.push(pickupLon);
    }
    const bounds: [[number, number], [number, number]] = [
      [Math.min(...lats) - 0.03, Math.min(...lons) - 0.03],
      [Math.max(...lats) + 0.03, Math.max(...lons) + 0.03],
    ];
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 13 });
  }, [map, crashLat, crashLon, optimalLat, optimalLon, pickupLat, pickupLon]);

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
  pickupLeg = null,
}: NH16MapProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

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

  if (!mounted) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#09090B] text-xs text-[#A1A1AA]">
        Initializing corridor map...
      </div>
    );
  }

  const cartoApiKey = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim() || "";
  const useCarto = cartoApiKey.length > 0;
  const tileUrl = useCarto
    ? isDark
      ? `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(cartoApiKey)}`
      : `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(cartoApiKey)}`
    : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#09090B] ${
        !useCarto && isDark ? "prana-osm-dark" : ""
      }`}
    >
      <MapContainer
        key="nh16-corridor-map"
        center={[20.24, 85.75]}
        zoom={11}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          key={`${useCarto ? "carto" : "osm"}-${isDark ? "dark" : "light"}`}
          attribution={
            useCarto
              ? "&copy; OpenStreetMap contributors &copy; CARTO"
              : "&copy; OpenStreetMap contributors"
          }
          subdomains={useCarto ? "abcd" : "abc"}
          maxZoom={19}
          url={tileUrl}
        />

        {optimalEntry && (
          <MapViewportSync
            crashLat={crashLat}
            crashLon={crashLon}
            optimalLat={optimalEntry.hospital.lat}
            optimalLon={optimalEntry.hospital.lon}
            pickupLat={pickupLeg?.base.lat}
            pickupLon={pickupLeg?.base.lon}
          />
        )}

        {/* Simulated 108 Ambulance Pickup Leg (Dashed Emerald) */}
        {pickupLeg && (
          <>
            <Polyline
              positions={[
                [pickupLeg.base.lat, pickupLeg.base.lon],
                [crashLat, crashLon],
              ]}
              pathOptions={{
                color: "#10B981",
                weight: 3,
                opacity: 0.9,
                dashArray: "4 6",
              }}
            />
            <CircleMarker
              center={[pickupLeg.base.lat, pickupLeg.base.lon]}
              radius={7}
              pathOptions={{
                color: "#FAFAFA",
                weight: 2,
                fillColor: "#10B981",
                fillOpacity: 1,
              }}
            >
              <Tooltip direction="left" offset={[-8, 0]} permanent>
                <div className="leading-tight">
                  <div className="font-mono-data text-[9px] font-semibold tracking-[0.04em] text-[#10B981]">
                    108 BASE (SIM)
                  </div>
                  <div className="font-mono-data text-[9px] tabular-nums text-[#A1A1AA]">
                    t_pickup {pickupLeg.effectivePickupMin.toFixed(1)}m
                  </div>
                </div>
              </Tooltip>
              <Popup>
                <div className="min-w-[190px] space-y-1 text-xs">
                  <div className="font-semibold text-[#FAFAFA]">
                    {pickupLeg.base.label}
                  </div>
                  <div className="font-mono-data text-[10px] tabular-nums text-[#A1A1AA]">
                    {pickupLeg.distanceKm.toFixed(1)} km · t_pickup{" "}
                    {pickupLeg.effectivePickupMin.toFixed(1)} min
                  </div>
                  <div className="text-[10px] text-[#71717A]">
                    Simulated staging post ({pickupLeg.base.ambulanceType === "TYPE_D_ALS" ? "Type D ALS" : "Type C BLS"}). Production replaces this pin with live AIS-140 GPS.
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          </>
        )}

        {/* Naive Nearest Route (Dashed Amber) */}
        {naiveLine.length > 1 && naiveId !== optimalId && (
          <Polyline
            positions={naiveLine}
            pathOptions={{
              color: "#D97706",
              weight: 3,
              opacity: 0.9,
              dashArray: "6 6",
            }}
          />
        )}

        {/* PranaTPL Optimal Route (Solid Blue) */}
        {optimalLine.length > 1 && (
          <Polyline
            positions={optimalLine}
            pathOptions={{
              color: "#3B82F6",
              weight: 4,
              opacity: 0.95,
            }}
          />
        )}

        {/* Active Crash Pin */}
        <CircleMarker
          center={[crashLat, crashLon]}
          radius={8}
          pathOptions={{
            color: "#FAFAFA",
            weight: 2,
            fillColor: "#EF4444",
            fillOpacity: 1,
          }}
        >
          <Tooltip direction="top" offset={[0, -8]} permanent>
            <span className="font-mono-data text-[10px] font-semibold tracking-[0.04em] text-[#EF4444]">
              INCIDENT SITE
            </span>
          </Tooltip>
          <Popup>
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-[#FAFAFA]">Active Crash Location</div>
              <div className="font-mono-data text-[11px] tabular-nums text-[#A1A1AA]">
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
              ? "#EF4444"
              : hospital.liveStatus.status === "AMBER"
              ? "#D97706"
              : "#10B981";

          return (
            <CircleMarker
              key={hospital.id}
              center={[hospital.lat, hospital.lon]}
              radius={isOptimal ? 9 : isNaive ? 7.5 : 6}
              pathOptions={{
                color: isOptimal ? "#FAFAFA" : isNaive ? "#D97706" : "#27272A",
                weight: isOptimal ? 2.5 : 1.5,
                fillColor: statusColor,
                fillOpacity: 0.95,
              }}
            >
              {(isOptimal || isNaive) && (
                <Tooltip direction="right" offset={[10, 0]} permanent>
                  <div className="leading-tight">
                    <div className="text-[10px] font-semibold text-[#FAFAFA]">
                      {hospital.shortName}
                    </div>
                    <div className="font-mono-data text-[9px] tabular-nums text-[#A1A1AA]">
                      {isOptimal ? "OPTIMAL" : "NEAREST"} | TPL {hospital.tplScore.toFixed(2)}
                    </div>
                  </div>
                </Tooltip>
              )}
              <Popup>
                <div className="min-w-[200px] space-y-1.5 text-xs">
                  <div className="font-semibold text-[#FAFAFA]">{hospital.name}</div>
                  <div className="text-[10px] text-[#71717A]">{hospital.level}</div>
                  <div className="grid grid-cols-2 gap-1 pt-0.5 font-mono-data text-[10px] tabular-nums">
                    <span className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 text-[#FAFAFA]">
                      TPL {hospital.tplScore.toFixed(2)}
                    </span>
                    <span className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 text-[#FAFAFA]">
                      ER {hospital.liveStatus.status}
                    </span>
                    <span className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 text-[#FAFAFA]">
                      Idx {(entry.survivalScore * 100).toFixed(1)}%
                    </span>
                    <span className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 text-[#FAFAFA]">
                      T_def {entry.tDefMin.toFixed(1)}m
                    </span>
                  </div>
                  <div className="pt-0.5 font-mono-data text-[10px] text-[#A1A1AA]">
                    CT: {hospital.liveStatus.ctOperational ? "Ready" : "Offline"} · Blood:{" "}
                    {hospital.liveStatus.bloodBankReady ? "Ready" : "No"} · Neuro:{" "}
                    {hospital.hasNeurosurgery ? "Yes" : "No"}
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Honest Route Engine Status Pill (top-right) */}
      <div className="pointer-events-none absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B]/92 px-2.5 py-1 font-mono-data text-[10px] font-medium text-[#FAFAFA] backdrop-blur-md">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            optimalRoute?.source === "OSRM_LIVE" ? "bg-[#059669]" : "bg-[#D97706]"
          }`}
        />
        <span>
          Route Engine:{" "}
          {optimalRoute?.source === "OSRM_LIVE"
            ? "OSRM Live"
            : "Offline Bezier Fallback"}
        </span>
      </div>

      {/* Dark Glass Legend Overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-md border border-[#27272A] bg-[#09090B]/90 px-3 py-1.5 text-[10px] font-medium text-[#FAFAFA] backdrop-blur-md">
        {pickupLeg && (
          <span className="inline-flex items-center gap-1.5 text-[#10B981]">
            <span className="h-0 w-3.5 border-t border-dashed border-[#10B981]" />
            108 Pickup (SIM)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-3.5 bg-[#3B82F6]" />
          Optimal ({optimalRoute?.source === "OSRM_LIVE" ? "OSRM" : "Fallback"})
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
          <span className="h-0 w-3.5 border-t border-dashed border-[#D97706]" />
          Nearest
        </span>
        <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" /> Green
        </span>
        <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" /> Amber
        </span>
        <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" /> Red
        </span>
      </div>
    </div>
  );
}
