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
    <div className="flex min-h-[100dvh] flex-col bg-[#09090B] text-[#FAFAFA] lg:h-[100dvh] lg:overflow-hidden">
      <TopNav />

      <main className="grid flex-1 grid-cols-1 lg:h-[calc(100vh-48px)] lg:grid-cols-[290px_1fr_360px] lg:overflow-hidden">
        <IncidentFeed
          incidents={incidents}
          selectedId={selectedId}
          onSelect={(inc) => {
            setSelectedId(inc.id);
            setDispatchedNotice(undefined);
          }}
          onOpenSmsIngest={() => setSmsModalOpen(true)}
        />

        <section className="flex min-h-[460px] flex-col bg-[#09090B] lg:min-h-0">
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[#27272A] bg-[#111113] px-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <h1 className="truncate text-xs font-semibold tracking-tight text-[#FAFAFA]">
                NH-16 Dispatch Command
              </h1>
              <span className="hidden font-mono-data text-[10px] tabular-nums text-[#71717A] sm:inline">
                {activeLat.toFixed(4)}, {activeLon.toFixed(4)}
                {activeIncident ? ` · ${activeIncident.id}` : " · Khordha Bypass"}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="hidden font-mono-data text-[10px] text-[#A1A1AA] sm:inline">
                OPT: <strong className="text-[#FAFAFA]">{routing.optimal.hospital.shortName}</strong>
              </span>
              <Link
                href="/board"
                className="inline-flex h-6 items-center rounded-md border border-[#27272A] bg-[#18181B] px-2 text-[10px] font-medium text-[#D4D4D8] transition-colors hover:border-[#3F3F46] hover:text-[#FAFAFA]"
              >
                Wallboard
              </Link>
            </div>
          </div>
          <div className="relative flex-1 min-h-[420px] lg:min-h-0">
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
