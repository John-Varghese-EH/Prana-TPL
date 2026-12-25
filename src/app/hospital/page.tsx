"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Search, ShieldCheck } from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import { CapacityHeartbeat } from "@/components/hospital/CapacityHeartbeat";
import { StandardsModal } from "@/components/hospital/StandardsModal";
import {
  TraumaBriefCard,
  type DiversionReason,
} from "@/components/hospital/TraumaBriefCard";
import {
  mergeAllHospitals,
  NH16_DEFAULT_CRASH_PIN,
  NH16_HOSPITALS,
} from "@/lib/data/nh16Hospitals";
import {
  patchIncident,
  subscribeHospitalStatuses,
  subscribeIncidents,
  upsertHospitalStatus,
  upsertIncident,
} from "@/lib/firebase/repository";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import { buildEdarPreReport } from "@/lib/standards/edarBuilder";
import {
  buildFhirR4Bundle,
  buildTms2TreatmentId,
} from "@/lib/standards/fhirBuilder";
import type { HospitalLiveStatus, IncidentRecord } from "@/lib/types/domain";

export default function HospitalPage() {
  const [selectedHospitalId, setSelectedHospitalId] = useState(
    NH16_HOSPITALS[0]?.id ?? ""
  );
  const [comboOpen, setComboOpen] = useState(false);
  const [facilityQuery, setFacilityQuery] = useState("");
  const comboRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [hospitalStatuses, setHospitalStatuses] = useState<
    Record<string, HospitalLiveStatus>
  >({});
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [simulating, setSimulating] = useState(false);

  const [modalState, setModalState] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    filename: string;
    payload: unknown;
  }>({
    open: false,
    title: "",
    subtitle: "",
    filename: "",
    payload: null,
  });

  useEffect(() => {
    const unsubHosp = subscribeHospitalStatuses((map) => setHospitalStatuses(map));
    const unsubInc = subscribeIncidents((items) => setIncidents(items));
    return () => {
      unsubHosp();
      unsubInc();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setComboOpen(true);
        setTimeout(() => searchRef.current?.focus(), 20);
      } else if (e.key === "Escape") {
        setComboOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (comboRef.current && !comboRef.current.contains(e.target as Node)) {
        setComboOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const mergedHospitals = useMemo(
    () => mergeAllHospitals(hospitalStatuses, Date.now()),
    [hospitalStatuses]
  );

  const selectedHospital = useMemo(
    () =>
      mergedHospitals.find((h) => h.id === selectedHospitalId) ??
      mergedHospitals[0]!,
    [mergedHospitals, selectedHospitalId]
  );

  const filteredHospitals = useMemo(() => {
    const q = facilityQuery.trim().toLowerCase();
    if (!q) return NH16_HOSPITALS;
    return NH16_HOSPITALS.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.level.toLowerCase().includes(q)
    );
  }, [facilityQuery]);

  const incomingIncidents = useMemo(
    () =>
      incidents.filter((inc) => inc.assignedHospitalId === selectedHospital.id),
    [incidents, selectedHospital.id]
  );

  const handleStatusUpdate = async (next: HospitalLiveStatus) => {
    setSaving(true);
    try {
      await upsertHospitalStatus(next);
    } finally {
      setSaving(false);
    }
  };

  const handleSimulateInbound = async () => {
    setSimulating(true);
    try {
      const nowMs = Date.now();
      const numericId = Math.floor(10000000 + Math.random() * 89999999);
      const id = `PRN-${numericId.toString(16).toUpperCase().padStart(8, "0")}`;
      const record: IncidentRecord = {
        id,
        incidentNumericId: numericId,
        createdAt: nowMs,
        updatedAt: nowMs,
        dispatchedAt: nowMs,
        source: "ONLINE_PWA",
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        peakImpactG10: null,
        deltaVKmh: null,
        tiltDeg: null,
        classifierConfidence: 255,
        triage: {
          avpu: 3,
          airwayCompromise: true,
          bleeding: 2,
          headInjury: 2,
          helmetWorn: false,
          victimCount: 1,
          vehicleClass: 1,
          unconscious: true,
          entrapped: false,
        },
        rawSms: "PRANA1|AQFgqPQMGLkO1tFqaQ6gDwAA/0lPTwAAAAAAAAAAAAAAAFJ4",
        crcHex: "0x5278",
        rahVeerOptIn: true,
        reporterHashHex: "SIMULATED-108",
        status: "DISPATCHED",
        assignedHospitalId: selectedHospital.id,
        assignedHospitalName: selectedHospital.name,
        ambulanceType: "TYPE_D_ALS",
        etaMinutes: 11.4,
        tDefMinutes: 18.2,
        survivalScore: 0.842,
        pmRahatWindowHours: 24,
      };
      record.fhirBundle = buildFhirR4Bundle(
        record,
        selectedHospital
      ) as unknown as Record<string, unknown>;
      record.edarPreReport = buildEdarPreReport(
        record,
        selectedHospital
      ) as unknown as Record<string, unknown>;
      await upsertIncident(record);
    } finally {
      setSimulating(false);
    }
  };

  const handleAcceptArrival = async (inc: IncidentRecord) => {
    const tms2TreatmentId = buildTms2TreatmentId(inc);
    await patchIncident(inc.id, {
      status: "ARRIVED",
      hospitalAckStatus: "ACCEPTED",
      hospitalAckAt: Date.now(),
      tms2TreatmentId,
    });
    const decrementedBeds = Math.max(
      0,
      selectedHospital.liveStatus.availableTraumaBeds - inc.triage.victimCount
    );
    await handleStatusUpdate({
      ...selectedHospital.liveStatus,
      availableTraumaBeds: decrementedBeds,
      lastHeartbeatAt: Date.now(),
      updatedBy: "er-accept-arrival",
    });
  };

  const handleRedirectWithReason = async (
    inc: IncidentRecord,
    targetHospitalId: string,
    reason: DiversionReason
  ) => {
    const target = mergedHospitals.find((h) => h.id === targetHospitalId);
    if (!target) return;
    const candidates = mergedHospitals.filter((h) => h.id !== selectedHospital.id);
    const routed = calculateSurvivalRouting(
      inc.lat,
      inc.lon,
      inc.triage,
      candidates,
      { weather: "CLEAR", timeOfDay: "DAY" }
    );
    const targetEval =
      routed.rankedHospitals.find((r) => r.hospital.id === targetHospitalId) ??
      routed.optimal;

    await patchIncident(inc.id, {
      status: "DISPATCHED",
      hospitalAckStatus: "REDIRECTED",
      redirectedFrom: selectedHospital.id,
      redirectReason: reason,
      redirectedAt: Date.now(),
      assignedHospitalId: target.id,
      assignedHospitalName: target.name,
      etaMinutes: Number(targetEval.effectiveDriveMin.toFixed(1)),
      tDefMinutes: Number(targetEval.tDefMin.toFixed(1)),
      survivalScore: Number(targetEval.survivalScore.toFixed(4)),
      fhirBundle: buildFhirR4Bundle(inc, target) as unknown as Record<string, unknown>,
      edarPreReport: buildEdarPreReport(inc, target) as unknown as Record<string, unknown>,
    });
  };

  const handleToggleChecklist = async (
    inc: IncidentRecord,
    itemKey: string,
    nextVal: boolean
  ) => {
    const updated = { ...(inc.erStandbyChecklist ?? {}), [itemKey]: nextVal };
    await patchIncident(inc.id, { erStandbyChecklist: updated });
  };

  const handleConfirmPoliceEdar = async (inc: IncidentRecord) => {
    await patchIncident(inc.id, { edarPoliceConfirmedAt: Date.now() });
  };

  const otherActiveIncidents = useMemo(
    () =>
      incidents.filter(
        (i) =>
          i.assignedHospitalId &&
          i.assignedHospitalId !== selectedHospital.id &&
          i.status !== "CLOSED"
      ),
    [incidents, selectedHospital.id]
  );

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-5 md:pb-8">
        {/* Unified Facility Command Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#27272A] pb-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#71717A]">
              <Building2 className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
              <span>Receiving ER Console</span>
              {selectedHospital.pmRahatEmpaneled && (
                <>
                  <span className="text-[#3F3F46]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#10B981]">
                    <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                    PM-RAHAT
                  </span>
                </>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h1 className="truncate text-lg font-semibold tracking-tight text-[#FAFAFA]">
                {selectedHospital.name}
              </h1>
              <span className="font-mono-data text-xs text-[#71717A]">
                {selectedHospital.level}
              </span>
              <span className="font-mono-data rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#FAFAFA]">
                TPL {selectedHospital.tplScore.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Single Unified Searchable Combobox (⌘K style) */}
          <div ref={comboRef} className="relative w-full sm:w-80">
            <button
              type="button"
              onClick={() => {
                setComboOpen((v) => !v);
                setTimeout(() => searchRef.current?.focus(), 20);
              }}
              aria-haspopup="listbox"
              aria-expanded={comboOpen}
              className="flex h-12 w-full touch-manipulation items-center justify-between gap-2 rounded-xl border border-[#27272A] bg-[#111113] px-3.5 text-xs text-[#FAFAFA] transition-colors hover:border-[#3F3F46] active:scale-[0.99] sm:h-9 sm:rounded-md sm:px-3"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#71717A]" strokeWidth={1.75} />
                <span className="truncate">{selectedHospital.shortName}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <kbd className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 font-mono-data text-[9px] text-[#71717A]">
                  ⌘K
                </kbd>
                <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
              </span>
            </button>

            {comboOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-full overflow-hidden rounded-lg border border-[#27272A] bg-[#111113] shadow-2xl">
                <div className="flex items-center gap-2 border-b border-[#27272A] px-3 py-2">
                  <Search className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
                  <input
                    ref={searchRef}
                    type="search"
                    value={facilityQuery}
                    onChange={(e) => setFacilityQuery(e.target.value)}
                    placeholder="Switch facility by name, city, level..."
                    className="w-full bg-transparent text-xs text-[#FAFAFA] placeholder:text-[#52525B] focus:outline-none"
                  />
                </div>
                <ul role="listbox" className="max-h-64 divide-y divide-[#27272A] overflow-y-auto">
                  {filteredHospitals.map((h) => {
                    const active = h.id === selectedHospitalId;
                    return (
                      <li key={h.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSelectedHospitalId(h.id);
                            setComboOpen(false);
                            setFacilityQuery("");
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#18181B] text-[#FAFAFA]"
                              : "text-[#A1A1AA] hover:bg-[#18181B]/70 hover:text-[#FAFAFA]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium">{h.name}</div>
                            <div className="text-[10px] text-[#52525B]">
                              {h.city} · {h.level}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
                              {h.tplScore.toFixed(2)}
                            </span>
                            {active && (
                              <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                  {filteredHospitals.length === 0 && (
                    <li className="px-3 py-4 text-center text-xs text-[#52525B]">
                      No facilities match &ldquo;{facilityQuery}&rdquo;
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        {selectedHospital.isStale && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D97706]/40 bg-[#111113] px-4 py-2.5 text-xs text-[#D97706]">
            <span>
              <strong>Capacity Watchdog:</strong> No heartbeat received for over 4
              hours. Dispatch routing marks this facility stale until refreshed.
            </span>
            <button
              type="button"
              onClick={() =>
                handleStatusUpdate({
                  ...selectedHospital.liveStatus,
                  lastHeartbeatAt: Date.now(),
                  updatedBy: "watchdog-ping",
                })
              }
              className="h-7 rounded-md bg-[#FAFAFA] px-3 text-[11px] font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
            >
              Ping Heartbeat Now
            </button>
          </div>
        )}

        <CapacityHeartbeat
          hospital={selectedHospital}
          saving={saving}
          onUpdate={handleStatusUpdate}
        />

        {/* Pre-Arrival Standby Board */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
                Pre-Arrival Standby Board
              </h2>
              <span className="font-mono-data text-[10px] tabular-nums text-[#71717A]">
                ({incomingIncidents.length} inbound)
              </span>
            </div>
            <span className="font-mono-data text-[10px] text-[#52525B]">
              {selectedHospital.id}
            </span>
          </div>

          {incomingIncidents.length === 0 ? (
            <div className="overflow-hidden rounded-lg border border-[#27272A] bg-[#111113]">
              <div className="grid grid-cols-5 border-b border-[#27272A] bg-[#09090B] px-4 py-2 font-mono-data text-[10px] uppercase tracking-[0.06em] text-[#52525B]">
                <span>ETA</span>
                <span>Unit</span>
                <span>Severity</span>
                <span>Protocol</span>
                <span className="text-right">FHIR R4</span>
              </div>
              <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
                <p className="text-xs font-medium text-[#A1A1AA]">
                  Standby · No ambulances currently inbound to{" "}
                  {selectedHospital.shortName}
                </p>
                <p className="max-w-md text-[11px] text-[#52525B]">
                  Dispatched units stream live pre-arrival briefs, trauma standby
                  checklists, and HL7 FHIR R4 bundles directly into this board.
                </p>
                {otherActiveIncidents.length > 0 && (
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2 rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[11px] text-[#D4D4D8]">
                    <span>Active Corridor Watch:</span>
                    {otherActiveIncidents.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.assignedHospitalId) {
                            setSelectedHospitalId(item.assignedHospitalId);
                          }
                        }}
                        className="rounded border border-[#3F3F46] bg-[#18181B] px-2 py-0.5 font-mono-data text-[10px] font-semibold text-[#FAFAFA] hover:bg-[#27272A]"
                      >
                        Switch to {item.assignedHospitalName ?? item.assignedHospitalId} ({item.id})
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  disabled={simulating}
                  onClick={handleSimulateInbound}
                  className="mt-1 inline-flex h-8 items-center rounded-md border border-[#27272A] bg-[#18181B] px-3 text-[11px] font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46] disabled:opacity-50"
                >
                  {simulating
                    ? "Loading..."
                    : "Load NH-16 Reference Pre-Alert (AIIMS BBSR)"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {incomingIncidents.map((inc) => {
                const alternates = calculateSurvivalRouting(
                  inc.lat,
                  inc.lon,
                  inc.triage,
                  mergedHospitals.filter((h) => h.id !== selectedHospital.id),
                  { weather: "CLEAR", timeOfDay: "DAY" }
                ).rankedHospitals;

                return (
                  <TraumaBriefCard
                    key={inc.id}
                    incident={inc}
                    hospital={selectedHospital}
                    alternateOptions={alternates}
                    onAccept={() => handleAcceptArrival(inc)}
                    onRedirectWithReason={(targetId, reason) =>
                      handleRedirectWithReason(inc, targetId, reason)
                    }
                    onToggleChecklist={(key, nextVal) =>
                      handleToggleChecklist(inc, key, nextVal)
                    }
                    onConfirmPoliceEdar={() => handleConfirmPoliceEdar(inc)}
                    onInspectFhir={() =>
                      setModalState({
                        open: true,
                        title: `HL7 FHIR R4 Document Bundle (${inc.id})`,
                        subtitle:
                          "NRCeS ABDM IG v6.5.0 Composition, anonymous Patient, Encounter, LOINC/SNOMED Observations, and STAT ServiceRequests.",
                        filename: `prana-fhir-r4-${inc.id.toLowerCase()}.json`,
                        payload: buildFhirR4Bundle(inc, selectedHospital),
                      })
                    }
                    onInspectEdar={() =>
                      setModalState({
                        open: true,
                        title: `Police eDAR Pre-Report (${inc.id})`,
                        subtitle:
                          "MoRTH-eDAR-PreReport-v1.0 with PM-RAHAT clocks and DPDP Act 2023 Section 7(f) metadata.",
                        filename: `prana-edar-${inc.id.toLowerCase()}.json`,
                        payload: buildEdarPreReport(inc, selectedHospital),
                      })
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <StandardsModal
        open={modalState.open}
        title={modalState.title}
        subtitle={modalState.subtitle}
        filename={modalState.filename}
        payload={modalState.payload}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
