"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TopNav } from "@/components/layout/TopNav";
import { IncidentFeed } from "@/components/dispatch/IncidentFeed";
import { RouteInspector } from "@/components/dispatch/RouteInspector";
import { SmsIngestModal } from "@/components/dispatch/SmsIngestModal";
import {
  mergeAllHospitals,
  NH16_DEFAULT_CRASH_PIN,
} from "@/lib/data/nh16Hospitals";
import {
  patchIncident,
  subscribeHospitalStatuses,
  subscribeIncidents,
  upsertIncident,
} from "@/lib/firebase/repository";
import {
  calculateSurvivalRouting,
  determineAis125Ambulance,
  findNearestAmbulanceBase,
  type DriveOverride,
} from "@/lib/routing/survivalEngine";
import { useEnvConditions } from "@/lib/routing/envContext";
import {
  buildEdarPreReport,
  determinePmRahatWindowHours,
} from "@/lib/standards/edarBuilder";
import { buildFhirR4Bundle } from "@/lib/standards/fhirBuilder";
import type {
  HospitalLiveStatus,
  IncidentRecord,
  OsrmRouteResult,
  TriagePayload,
} from "@/lib/types/domain";

const NH16Map = dynamic(() => import("@/components/dispatch/NH16Map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center bg-[#09090B] font-mono-data text-xs text-[#71717A]">
      Loading NH-16 tactical map...
    </div>
  ),
});

const FALLBACK_TRIAGE: TriagePayload = {
  avpu: 3,
  airwayCompromise: true,
  bleeding: 2,
  headInjury: 2,
  helmetWorn: false,
  victimCount: 1,
  vehicleClass: 1,
  unconscious: true,
  entrapped: false,
};

export default function DispatchPage() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [hospitalStatuses, setHospitalStatuses] = useState<
    Record<string, HospitalLiveStatus>
  >({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { environment, setEnvironment } = useEnvConditions();
  const [ihtOriginId, setIhtOriginId] = useState<string | null>(null);
  const [simulatePickup, setSimulatePickup] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchedNotice, setDispatchedNotice] = useState<string | undefined>(
    undefined
  );
  const [mobilePane, setMobilePane] = useState<"map" | "queue" | "router">("map");

  const [naiveRoute, setNaiveRoute] = useState<OsrmRouteResult | null>(null);
  const [optimalRoute, setOptimalRoute] = useState<OsrmRouteResult | null>(null);
  const [driveOverrides, setDriveOverrides] = useState<
    Record<string, DriveOverride>
  >({});

  useEffect(() => {
    const unsubInc = subscribeIncidents((items) => {
      setIncidents(items);
      if (items.length > 0) {
        setSelectedId((prev) => prev ?? items[0]!.id);
      }
    });
    const unsubHosp = subscribeHospitalStatuses((map) => {
      setHospitalStatuses(map);
    });
    const tick = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => {
      unsubInc();
      unsubHosp();
      clearInterval(tick);
    };
  }, []);

  const activeIncident = useMemo(
    () => incidents.find((i) => i.id === selectedId) ?? null,
    [incidents, selectedId]
  );

  const activeLat = activeIncident?.lat ?? NH16_DEFAULT_CRASH_PIN.lat;
  const activeLon = activeIncident?.lon ?? NH16_DEFAULT_CRASH_PIN.lon;
  const activeTriage = activeIncident?.triage ?? FALLBACK_TRIAGE;

  const hospitals = useMemo(
    () => mergeAllHospitals(hospitalStatuses, nowMs),
    [hospitalStatuses, nowMs]
  );

  const routableHospitals = useMemo(
    () =>
      ihtOriginId
        ? hospitals.filter((h) => h.id !== ihtOriginId)
        : hospitals,
    [hospitals, ihtOriginId]
  );

  const ihtOrigin = ihtOriginId
    ? hospitals.find((h) => h.id === ihtOriginId)
    : undefined;
  const routeOriginLat = ihtOrigin?.lat ?? activeLat;
  const routeOriginLon = ihtOrigin?.lon ?? activeLon;

  const pickupLeg = useMemo(() => {
    if (!simulatePickup) return null;
    const ambulance = determineAis125Ambulance(activeTriage);
    return findNearestAmbulanceBase(
      routeOriginLat,
      routeOriginLon,
      ambulance.type,
      environment
    );
  }, [simulatePickup, activeTriage, routeOriginLat, routeOriginLon, environment]);

  const routing = useMemo(
    () =>
      calculateSurvivalRouting(
        routeOriginLat,
        routeOriginLon,
        activeTriage,
        routableHospitals,
        environment,
        driveOverrides,
        { pickupMin: pickupLeg?.effectivePickupMin ?? 0 }
      ),
    [
      routeOriginLat,
      routeOriginLon,
      activeTriage,
      routableHospitals,
      environment,
      driveOverrides,
      pickupLeg,
    ]
  );

  const naiveHospitalId = routing.naiveNearest.hospital.id;
  const optimalHospitalId = routing.optimal.hospital.id;
  const naiveLat = routing.naiveNearest.hospital.lat;
  const naiveLon = routing.naiveNearest.hospital.lon;
  const optLat = routing.optimal.hospital.lat;
  const optLon = routing.optimal.hospital.lon;

  useEffect(() => {
    let cancelled = false;

    const fetchRoute = async (
      toLat: number,
      toLon: number
    ): Promise<OsrmRouteResult | null> => {
      try {
        const res = await fetch(
          `/api/osrm?fromLat=${activeLat}&fromLon=${activeLon}&toLat=${toLat}&toLon=${toLon}`
        );
        if (!res.ok) return null;
        return (await res.json()) as OsrmRouteResult;
      } catch {
        return null;
      }
    };

    Promise.all([
      fetchRoute(naiveLat, naiveLon),
      fetchRoute(optLat, optLon),
    ]).then(([naiveRes, optRes]) => {
      if (cancelled) return;
      setNaiveRoute(naiveRes);
      setOptimalRoute(optRes);
      setDriveOverrides((prev) => {
        const next = { ...prev };
        if (naiveRes) {
          next[naiveHospitalId] = {
            distanceKm: naiveRes.distanceKm,
            baseDriveMin: naiveRes.durationMin,
            source: naiveRes.source,
          };
        }
        if (optRes) {
          next[optimalHospitalId] = {
            distanceKm: optRes.distanceKm,
            baseDriveMin: optRes.durationMin,
            source: optRes.source,
          };
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [activeLat, activeLon, naiveLat, naiveLon, optLat, optLon, naiveHospitalId, optimalHospitalId]);

  const handleDispatch = async () => {
    setDispatching(true);
    setDispatchedNotice(undefined);
    try {
      const nowMs = Date.now();
      let target = activeIncident;
      if (!target) {
        const numericId = Math.floor(10000000 + Math.random() * 89999999);
        const created: IncidentRecord = {
          id: `PRN-${numericId.toString(16).toUpperCase().padStart(8, "0")}`,
          incidentNumericId: numericId,
          createdAt: nowMs,
          updatedAt: nowMs,
          source: "ONLINE_PWA",
          lat: activeLat,
          lon: activeLon,
          peakImpactG10: null,
          deltaVKmh: null,
          tiltDeg: null,
          classifierConfidence: 255,
          triage: activeTriage,
          rawSms: "PRANA1|AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
          crcHex: "0x0000",
          rahVeerOptIn: false,
          reporterHashHex: "DISPATCH-UNIT",
          status: "NEW",
        };
        await upsertIncident(created);
        target = created;
        setSelectedId(created.id);
      }

      const assignedHospital = routing.optimal.hospital;
      const pmRahatWindowHours = determinePmRahatWindowHours(target);
      const enriched: IncidentRecord = {
        ...target,
        status: "DISPATCHED",
        assignedHospitalId: assignedHospital.id,
        assignedHospitalName: assignedHospital.name,
        ambulanceType: routing.ambulanceType,
        etaMinutes: Number(routing.optimal.effectiveDriveMin.toFixed(1)),
        tDefMinutes: Number(routing.optimal.tDefMin.toFixed(1)),
        survivalScore: Number(routing.optimal.survivalScore.toFixed(4)),
        dispatchedAt: nowMs,
        pmRahatWindowHours,
      };
      const fhirBundle = buildFhirR4Bundle(enriched, assignedHospital);
      const edarPreReport = buildEdarPreReport(enriched, assignedHospital);

      await patchIncident(target.id, {
        status: "DISPATCHED",
        assignedHospitalId: assignedHospital.id,
        assignedHospitalName: assignedHospital.name,
        ambulanceType: routing.ambulanceType,
        etaMinutes: enriched.etaMinutes,
        tDefMinutes: enriched.tDefMinutes,
        survivalScore: enriched.survivalScore,
        dispatchedAt: nowMs,
        pmRahatWindowHours,
        fhirBundle: fhirBundle as unknown as Record<string, unknown>,
        edarPreReport: edarPreReport as unknown as Record<string, unknown>,
      });

      setDispatchedNotice(assignedHospital.shortName);
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#09090B] text-[#FAFAFA]">
      <TopNav />

      {/* Mobile Floating Segmented Switcher (< lg) */}
      <div className="flex shrink-0 items-center justify-center border-b border-[#27272A] bg-[#111113] px-4 py-2 lg:hidden">
        <div
          role="tablist"
          aria-label="Dispatch view"
          className="grid w-full max-w-sm grid-cols-3 gap-1 rounded-xl border border-[#27272A] bg-[#09090B] p-1"
        >
          {(
            [
              { id: "map", label: "Map" },
              { id: "queue", label: `Queue (${incidents.length})` },
              { id: "router", label: "Router" },
            ] as const
          ).map((tab) => {
            const active = mobilePane === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobilePane(tab.id)}
                className={`min-h-[36px] touch-manipulation rounded-lg text-xs font-semibold transition-all active:scale-[0.98] ${
                  active
                    ? "bg-[#18181B] text-[#FAFAFA] ring-1 ring-[#3F3F46]"
                    : "text-[#71717A]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="relative grid flex-1 grid-cols-1 overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] lg:h-[calc(100vh-48px)] lg:grid-cols-[290px_1fr_360px] lg:pb-0">
        <div
          className={`${
            mobilePane === "queue" ? "flex" : "hidden"
          } h-full flex-col overflow-hidden lg:flex`}
        >
          <IncidentFeed
            incidents={incidents}
            selectedId={selectedId}
            onSelect={(inc) => {
              setSelectedId(inc.id);
              setDispatchedNotice(undefined);
              setMobilePane("map");
            }}
            onOpenSmsIngest={() => setSmsModalOpen(true)}
          />
        </div>

        <section
          className={`${
            mobilePane === "map" ? "flex" : "hidden"
          } relative h-full flex-col bg-[#09090B] lg:flex lg:min-h-0`}
        >
          <div className="hidden h-11 shrink-0 items-center justify-between gap-2 border-b border-[#27272A] bg-[#111113] px-3.5 lg:flex">
            <div className="flex min-w-0 items-center gap-3">
              <h1 className="truncate text-xs font-semibold tracking-tight text-[#FAFAFA]">
                NH-16 Dispatch Command
              </h1>
              <span className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
                {activeLat.toFixed(4)}, {activeLon.toFixed(4)}
                {activeIncident ? ` · ${activeIncident.id}` : " · Khordha Bypass"}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="font-mono-data text-[10px] text-[#A1A1AA]">
                Best: <strong className="text-[#FAFAFA]">{routing.optimal.hospital.shortName}</strong>
              </span>
              <select
                aria-label="Transfer patient from a smaller clinic"
                value={ihtOriginId ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setIhtOriginId(val || null);
                  setDispatchedNotice(undefined);
                }}
                className="h-6 rounded-md border border-[#27272A] bg-[#18181B] px-1.5 text-[10px] text-[#D4D4D8] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="">Transfer from Clinic...</option>
                {hospitals
                  .filter((h) => h.level === "Primary/CHC")
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      From {h.shortName}
                    </option>
                  ))}
              </select>
              <Link
                href="/board"
                className="inline-flex h-6 items-center rounded-md border border-[#27272A] bg-[#18181B] px-2 text-[10px] font-medium text-[#D4D4D8] transition-colors hover:border-[#3F3F46] hover:text-[#FAFAFA]"
              >
                Wallboard
              </Link>
            </div>
          </div>

          <div className="relative min-h-[calc(100dvh-176px)] flex-1 lg:min-h-0">
            <NH16Map
              crashLat={routeOriginLat}
              crashLon={routeOriginLon}
              rankedHospitals={routing.rankedHospitals}
              naiveId={naiveHospitalId}
              optimalId={optimalHospitalId}
              naiveRoute={naiveRoute}
              optimalRoute={optimalRoute}
              pickupLeg={pickupLeg}
            />

            {/* Mobile Bottom Summary Card */}
            <div className="absolute inset-x-3 bottom-3 z-[450] rounded-2xl border border-[#27272A] bg-[#111113]/95 p-3.5 shadow-2xl backdrop-blur-xl lg:hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                    {routing.optimal.hospital.shortName}
                  </div>
                  <div className="mt-0.5 font-mono-data text-[11px] tabular-nums text-[#A1A1AA]">
                    <span className="text-[#10B981]">
                      {routing.minutesSaved >= 0 ? "+" : ""}
                      {routing.minutesSaved.toFixed(1)}m saved
                    </span>{" "}
                    | {routing.survivalGainRatio.toFixed(2)}x
                    {pickupLeg ? ` · T+${pickupLeg.effectivePickupMin.toFixed(0)}m SIM` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobilePane("router")}
                  className="min-h-[40px] shrink-0 rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 text-xs font-medium text-[#D4D4D8] active:scale-[0.97]"
                >
                  Details
                </button>
              </div>
              <button
                type="button"
                disabled={dispatching}
                onClick={handleDispatch}
                className="mt-2.5 flex min-h-[48px] w-full touch-manipulation items-center justify-center rounded-xl bg-[#FFFFFF] px-4 text-xs font-semibold text-[#09090B] transition-all active:scale-[0.98] disabled:opacity-60"
              >
                {dispatching
                  ? "Transmitting..."
                  : `Arm Dispatch to ${routing.optimal.hospital.shortName}`}
              </button>
            </div>
          </div>
        </section>

        <div
          className={`${
            mobilePane === "router" ? "flex" : "hidden"
          } h-full flex-col overflow-hidden lg:flex`}
        >
          <RouteInspector
            routing={routing}
            environment={environment}
            onEnvironmentChange={setEnvironment}
            simulatePickup={simulatePickup}
            onToggleSimulatePickup={setSimulatePickup}
            pickupLeg={pickupLeg}
            onDispatch={handleDispatch}
            dispatching={dispatching}
            dispatchedHospitalName={dispatchedNotice}
          />
        </div>
      </main>

      <SmsIngestModal
        open={smsModalOpen}
        onClose={() => setSmsModalOpen(false)}
        onIngest={async (record) => {
          await upsertIncident(record);
          setSelectedId(record.id);
        }}
      />
    </div>
  );
}
