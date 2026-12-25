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
  type DriveOverride,
} from "@/lib/routing/survivalEngine";
import {
  buildEdarPreReport,
  determinePmRahatWindowHours,
} from "@/lib/standards/edarBuilder";
import { buildFhirR4Bundle } from "@/lib/standards/fhirBuilder";
import type {
  HospitalLiveStatus,
  IncidentRecord,
  OsrmRouteResult,
  RoutingEnvironment,
  TriagePayload,
} from "@/lib/types/domain";

const NH16Map = dynamic(() => import("@/components/dispatch/NH16Map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-[14px] border border-[#E4E4E7] bg-[#F4F4F5] text-xs font-medium text-[#52525B]">
      Loading NH-16 map canvas...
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
  const [environment, setEnvironment] = useState<RoutingEnvironment>({
    weather: "CLEAR",
    timeOfDay: "DAY",
  });
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchedNotice, setDispatchedNotice] = useState<string | undefined>(
    undefined
  );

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
    return () => {
      unsubInc();
      unsubHosp();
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
    () => mergeAllHospitals(hospitalStatuses, Date.now()),
    [hospitalStatuses]
  );

  const routing = useMemo(
    () =>
      calculateSurvivalRouting(
        activeLat,
        activeLon,
        activeTriage,
        hospitals,
        environment,
        driveOverrides
      ),
    [activeLat, activeLon, activeTriage, hospitals, environment, driveOverrides]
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
          peakImpactG10: 125,
          deltaVKmh: 58,
          tiltDeg: 70,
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
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B]">
      <TopNav variant="light" />

      <main className="mx-auto max-w-[1600px] px-4 py-4">
        <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-88px)] lg:grid-cols-[290px_1fr_360px]">
          <IncidentFeed
            incidents={incidents}
            selectedId={selectedId}
            onSelect={(inc) => {
              setSelectedId(inc.id);
              setDispatchedNotice(undefined);
            }}
            onOpenSmsIngest={() => setSmsModalOpen(true)}
          />

          <section className="prana-card-light flex flex-col p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h1 className="text-sm font-semibold tracking-[-0.02em] text-[#09090B]">
                  NH-16 Dispatch Command & Live Routing
                </h1>
                <p className="font-mono-data text-[11px] text-[#52525B]">
                  Pin {activeLat.toFixed(4)}, {activeLon.toFixed(4)}
                  {!activeIncident ? " (Baseline NH-16 Khordha Bypass)" : ` (${activeIncident.id})`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="font-mono-data text-[11px] text-[#52525B]">
                  Optimal: <strong className="text-[#09090B]">{routing.optimal.hospital.shortName}</strong>
                </div>
                <Link
                  href="/board"
                  className="prana-press rounded-full border border-black/[0.08] bg-[#F7F7FA] px-2.5 py-1 text-[10.5px] font-semibold text-[#09090B] hover:bg-black/[0.05]"
                >
                  Wallboard
                </Link>
              </div>
            </div>
            <div className="flex-1">
              <NH16Map
                crashLat={activeLat}
                crashLon={activeLon}
                rankedHospitals={routing.rankedHospitals}
                naiveId={naiveHospitalId}
                optimalId={optimalHospitalId}
                naiveRoute={naiveRoute}
                optimalRoute={optimalRoute}
              />
            </div>
          </section>

          <RouteInspector
            routing={routing}
            environment={environment}
            onEnvironmentChange={setEnvironment}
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
