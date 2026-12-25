"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, ShieldCheck } from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import { CapacityHeartbeat } from "@/components/hospital/CapacityHeartbeat";
import { StandardsModal } from "@/components/hospital/StandardsModal";
import { TraumaBriefCard } from "@/components/hospital/TraumaBriefCard";
import { mergeAllHospitals, NH16_HOSPITALS } from "@/lib/data/nh16Hospitals";
import {
  patchIncident,
  subscribeHospitalStatuses,
  subscribeIncidents,
  upsertHospitalStatus,
} from "@/lib/firebase/repository";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import { buildEdarPreReport } from "@/lib/standards/edarBuilder";
import { buildFhirR4Bundle } from "@/lib/standards/fhirBuilder";
import type { HospitalLiveStatus, IncidentRecord } from "@/lib/types/domain";

export default function HospitalPage() {
  const [selectedHospitalId, setSelectedHospitalId] = useState(
    "aiims-bhubaneswar"
  );
  const [facilityQuery, setFacilityQuery] = useState("");
  const [hospitalStatuses, setHospitalStatuses] = useState<
    Record<string, HospitalLiveStatus>
  >({});
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [saving, setSaving] = useState(false);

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

  const handleAcceptArrival = async (inc: IncidentRecord) => {
    await patchIncident(inc.id, { status: "ARRIVED" });
  };

  const handleRedirectNextBest = async (inc: IncidentRecord) => {
    const candidates = mergedHospitals.filter((h) => h.id !== selectedHospital.id);
    if (candidates.length === 0) return;
    const routed = calculateSurvivalRouting(
      inc.lat,
      inc.lon,
      inc.triage,
      candidates,
      { weather: "CLEAR", timeOfDay: "DAY" }
    );
    const target = routed.optimal.hospital;
    await patchIncident(inc.id, {
      status: "DISPATCHED",
      assignedHospitalId: target.id,
      assignedHospitalName: target.name,
      etaMinutes: Number(routed.optimal.effectiveDriveMin.toFixed(1)),
      tDefMinutes: Number(routed.optimal.tDefMin.toFixed(1)),
      survivalScore: Number(routed.optimal.survivalScore.toFixed(4)),
      fhirBundle: buildFhirR4Bundle(inc, target) as unknown as Record<string, unknown>,
      edarPreReport: buildEdarPreReport(inc, target) as unknown as Record<string, unknown>,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B]">
      <TopNav variant="light" />

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E4E4E7] pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#52525B]">
              <Building2 className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
              Receiving Emergency Department Console
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-[-0.025em] text-[#09090B]">
              {selectedHospital.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
              <span>{selectedHospital.level}</span>
              <span>|</span>
              <span className="font-mono-data">
                TPL {selectedHospital.tplScore.toFixed(2)}
              </span>
              {selectedHospital.pmRahatEmpaneled && (
                <>
                  <span>|</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#059669]">
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                    PM-RAHAT Empaneled
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="w-full space-y-2 sm:w-80">
            <label
              htmlFor="hospital-selector"
              className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-[#52525B]"
            >
              Active Facility ({filteredHospitals.length})
            </label>
            <input
              type="search"
              value={facilityQuery}
              onChange={(e) => setFacilityQuery(e.target.value)}
              placeholder="Filter by name, city, or level..."
              aria-label="Filter facilities"
              className="w-full rounded-xl border border-[#D4D4D8] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#09090B] focus:border-[#2563EB] focus:outline-none"
            />
            <select
              id="hospital-selector"
              value={selectedHospitalId}
              onChange={(e) => setSelectedHospitalId(e.target.value)}
              className="w-full rounded-xl border border-[#D4D4D8] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#09090B] focus:border-[#2563EB] focus:outline-none"
            >
              {filteredHospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} (TPL {h.tplScore.toFixed(2)})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          {selectedHospital.isStale && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D97706]/35 bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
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
                className="prana-press rounded-full bg-[#D97706] px-3.5 py-1.5 font-semibold text-white hover:bg-[#B45309]"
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

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#09090B]">
                Incoming Pre-Arrival Trauma Briefs ({incomingIncidents.length})
              </h2>
              <span className="font-mono-data text-[11px] text-[#52525B]">
                Filtered by {selectedHospital.id}
              </span>
            </div>

            {incomingIncidents.length === 0 ? (
              <div className="prana-card-light border-dashed p-8 text-center">
                <p className="text-sm font-medium text-[#09090B]">
                  No ambulances currently inbound to {selectedHospital.shortName}
                </p>
                <p className="mt-1 text-xs text-[#52525B]">
                  Dispatch an incident from the Dispatch Command workspace to stream
                  live pre-arrival briefs, standby checklists, and HL7 FHIR R4 bundles.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {incomingIncidents.map((inc) => (
                  <TraumaBriefCard
                    key={inc.id}
                    incident={inc}
                    onAccept={() => handleAcceptArrival(inc)}
                    onRedirect={() => handleRedirectNextBest(inc)}
                    onInspectFhir={() =>
                      setModalState({
                        open: true,
                        title: `HL7 FHIR R4 Message Bundle (${inc.id})`,
                        subtitle:
                          "Anonymous trauma ID, Encounter, clinical Observations, and STAT ServiceRequests.",
                        filename: `fhir-${inc.id.toLowerCase()}.json`,
                        payload:
                          inc.fhirBundle ?? buildFhirR4Bundle(inc, selectedHospital),
                      })
                    }
                    onInspectEdar={() =>
                      setModalState({
                        open: true,
                        title: `eDAR Police Pre-Report (${inc.id})`,
                        subtitle:
                          "Structured crash pre-report with DPDP Act 2023 Section 7(f) metadata.",
                        filename: `edar-${inc.id.toLowerCase()}.json`,
                        payload:
                          inc.edarPreReport ??
                          buildEdarPreReport(inc, selectedHospital),
                      })
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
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
