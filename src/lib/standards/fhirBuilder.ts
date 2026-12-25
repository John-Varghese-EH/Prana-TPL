import {
  AVPU_LABELS,
  BLEEDING_LABELS,
  HEAD_INJURY_LABELS,
} from "@/lib/data/i18n";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import type { IncidentRecord, MergedHospital } from "@/lib/types/domain";

export interface FhirBundle {
  resourceType: "Bundle";
  id: string;
  identifier: {
    system: string;
    value: string;
  };
  meta: {
    lastUpdated: string;
    profile: string[];
  };
  type: "document";
  timestamp: string;
  extension: Array<{
    url: string;
    valueString: string;
  }>;
  entry: Array<{
    fullUrl: string;
    resource: Record<string, unknown>;
  }>;
}

const AVPU_SNOMED_MAP = [
  { code: "248234008", display: "Mentally alert" },
  { code: "300202002", display: "Responds to voice" },
  { code: "450847001", display: "Responds to painful stimuli" },
  { code: "422768004", display: "Unresponsive" },
] as const;

export function buildTms2TreatmentId(incident: IncidentRecord): string {
  if (incident.tms2TreatmentId) return incident.tms2TreatmentId;
  const d = new Date(incident.createdAt);
  const yyyymmdd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `TMS2-OD-${yyyymmdd}-${incident.id}`;
}

export function buildFhirR4Bundle(
  incident: IncidentRecord,
  hospital?: MergedHospital
): FhirBundle {
  const isoTime = new Date(incident.createdAt).toISOString();
  const profile = classifyTraumaProfile(incident.triage);
  const idLower = incident.id.toLowerCase();
  const anonPatientId = `anon-${idLower}`;
  const encounterId = `enc-${idLower}`;
  const compositionId = `comp-${idLower}`;
  const isManual =
    incident.classifierConfidence === 255 ||
    (incident.peakImpactG10 === null &&
      incident.deltaVKmh === null &&
      incident.tiltDeg === null);
  const avpuSnomed = AVPU_SNOMED_MAP[incident.triage.avpu] ?? AVPU_SNOMED_MAP[0];

  const standbyOrders: Array<{ code: string; display: string }> = [];
  if (profile.key === "HEAD_NEURO" || incident.triage.headInjury >= 1) {
    standbyOrders.push({
      code: "303653007",
      display: "Computed tomography of head (CT Scan Standby)",
    });
  }
  if (profile.key === "HEMORRHAGE" || incident.triage.bleeding >= 2) {
    standbyOrders.push({
      code: "116859006",
      display: "Transfusion of blood product (Blood Bank / MTP Standby)",
    });
  }
  if (incident.triage.airwayCompromise || incident.triage.unconscious) {
    standbyOrders.push({
      code: "230040009",
      display: "Airway management procedure (Advanced Airway Cart)",
    });
  }

  const observationEntries: FhirBundle["entry"] = [
    {
      fullUrl: `urn:uuid:obs-avpu-${idLower}`,
      resource: {
        resourceType: "Observation",
        id: `obs-avpu-${idLower}`,
        status: "final",
        code: {
          coding: [
            {
              system: "http://loinc.org",
              code: "80341-1",
              display: "Consciousness level (AVPU)",
            },
          ],
          text: "AVPU Consciousness Scale",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueCodeableConcept: {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: avpuSnomed.code,
              display: avpuSnomed.display,
            },
          ],
          text: AVPU_LABELS[incident.triage.avpu],
        },
      },
    },
    {
      fullUrl: `urn:uuid:obs-bleeding-${idLower}`,
      resource: {
        resourceType: "Observation",
        id: `obs-bleeding-${idLower}`,
        status: "final",
        code: {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "131148009",
              display: "Bleeding (Hemorrhage Severity)",
            },
          ],
          text: "Active Hemorrhage Severity",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueString: BLEEDING_LABELS[incident.triage.bleeding],
      },
    },
    {
      fullUrl: `urn:uuid:obs-head-${idLower}`,
      resource: {
        resourceType: "Observation",
        id: `obs-head-${idLower}`,
        status: "final",
        code: {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "82271004",
              display: "Injury of head",
            },
          ],
          text: "Suspected Head / Spine Trauma",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueString: HEAD_INJURY_LABELS[incident.triage.headInjury],
      },
    },
    {
      fullUrl: `urn:uuid:obs-airway-${idLower}`,
      resource: {
        resourceType: "Observation",
        id: `obs-airway-${idLower}`,
        status: "final",
        code: {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "267036007",
              display: "Dyspnea / Airway Compromise",
            },
          ],
          text: "Airway Compromise",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueBoolean: incident.triage.airwayCompromise,
      },
    },
    {
      fullUrl: `urn:uuid:obs-helmet-${idLower}`,
      resource: {
        resourceType: "Observation",
        id: `obs-helmet-${idLower}`,
        status: "final",
        code: {
          coding: [
            {
              system: "http://loinc.org",
              code: "74205-6",
              display: "Helmet worn during crash",
            },
          ],
          text: "Helmet Status",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueBoolean: incident.triage.helmetWorn,
      },
    },
    {
      fullUrl: `urn:uuid:obs-gnss-${idLower}`,
      resource: {
        resourceType: "Observation",
        id: `obs-gnss-${idLower}`,
        status: "final",
        code: {
          text: "Incident GNSS Coordinates",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        component: [
          {
            code: { text: "latitude" },
            valueQuantity: { value: Number(incident.lat.toFixed(6)), unit: "deg" },
          },
          {
            code: { text: "longitude" },
            valueQuantity: { value: Number(incident.lon.toFixed(6)), unit: "deg" },
          },
        ],
      },
    },
    {
      fullUrl: `urn:uuid:obs-kinematics-${idLower}`,
      resource: isManual
        ? {
            resourceType: "Observation",
            id: `obs-kinematics-${idLower}`,
            status: "final",
            code: { text: "Crash Kinematics (peakG, deltaV, tiltDeg)" },
            subject: { reference: `Patient/${anonPatientId}` },
            encounter: { reference: `Encounter/${encounterId}` },
            effectiveDateTime: isoTime,
            dataAbsentReason: {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/data-absent-reason",
                  code: "not-performed",
                  display: "Not Performed (Manual Bystander Entry)",
                },
              ],
            },
          }
        : {
            resourceType: "Observation",
            id: `obs-kinematics-${idLower}`,
            status: "final",
            code: { text: "Crash Kinematics (peakG, deltaV, tiltDeg)" },
            subject: { reference: `Patient/${anonPatientId}` },
            encounter: { reference: `Encounter/${encounterId}` },
            effectiveDateTime: isoTime,
            component: [
              {
                code: { text: "peakG" },
                valueQuantity: {
                  value: Number(((incident.peakImpactG10 ?? 0) / 10).toFixed(1)),
                  unit: "g",
                },
              },
              {
                code: { text: "deltaV" },
                valueQuantity: { value: incident.deltaVKmh ?? 0, unit: "km/h" },
              },
              {
                code: { text: "tiltDeg" },
                valueQuantity: { value: incident.tiltDeg ?? 0, unit: "deg" },
              },
            ],
          },
    },
  ];

  const requestEntries: FhirBundle["entry"] = standbyOrders.map((order, idx) => {
    const id = `req-${idLower}-${idx + 1}`;
    return {
      fullUrl: `urn:uuid:${id}`,
      resource: {
        resourceType: "ServiceRequest",
        id,
        status: "active",
        intent: "order",
        priority: "stat",
        code: {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: order.code,
              display: order.display,
            },
          ],
          text: order.display,
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        authoredOn: isoTime,
      },
    };
  });

  const compositionEntry: FhirBundle["entry"][number] = {
    fullUrl: `urn:uuid:${compositionId}`,
    resource: {
      resourceType: "Composition",
      id: compositionId,
      meta: {
        profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/OPConsultRecord"],
      },
      status: "final",
      type: {
        coding: [
          {
            system: "http://snomed.info/sct",
            code: "371530004",
            display: "Clinical consultation report",
          },
        ],
        text: "Pre-Hospital Trauma Pre-Arrival Brief",
      },
      subject: { reference: `Patient/${anonPatientId}` },
      encounter: { reference: `Encounter/${encounterId}` },
      date: isoTime,
      title: `PranaTPL Trauma Pre-Arrival Brief (${incident.id})`,
      section: [
        {
          title: "Pre-Hospital Observations",
          entry: observationEntries.map((e) => ({
            reference: e.fullUrl,
          })),
        },
        {
          title: "ER Standby Service Requests",
          entry: requestEntries.map((e) => ({
            reference: e.fullUrl,
          })),
        },
      ],
    },
  };

  const patientEntry: FhirBundle["entry"][number] = {
    fullUrl: `urn:uuid:${anonPatientId}`,
    resource: {
      resourceType: "Patient",
      id: anonPatientId,
      identifier: [
        {
          system: "https://pranatpl.odisha.gov.in/trauma-id",
          value: `PRANA-TRAUMA-${incident.id}`,
        },
      ],
      active: true,
      name: [{ text: "Anonymous Trauma Patient" }],
      abhaAddress: null,
      meta: {
        tag: [
          {
            system: "https://pranatpl.odisha.gov.in/legal-basis",
            code: "DPDP-2023-SEC-7F",
            display: "DPDP Act 2023 Section 7(f) - Medical Emergency (Zero PII)",
          },
        ],
      },
    },
  };

  const encounterEntry: FhirBundle["entry"][number] = {
    fullUrl: `urn:uuid:${encounterId}`,
    resource: {
      resourceType: "Encounter",
      id: encounterId,
      status:
        incident.hospitalAckStatus === "ACCEPTED" || incident.status === "ARRIVED"
          ? "arrived"
          : "planned",
      class: {
        system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
        code: "EMER",
        display: "emergency",
      },
      priority: { text: profile.label },
      subject: { reference: `Patient/${anonPatientId}` },
      period: { start: isoTime },
      serviceProvider: hospital
        ? {
            reference: `Organization/hfr-${hospital.id}`,
            display: hospital.name,
          }
        : undefined,
    },
  };

  return {
    resourceType: "Bundle",
    id: `bundle-${idLower}`,
    identifier: {
      system: "https://pranatpl.odisha.gov.in/incident",
      value: `PRANA-${incident.id}`,
    },
    meta: {
      lastUpdated: isoTime,
      profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle"],
    },
    type: "document",
    timestamp: isoTime,
    extension: [
      {
        url: "https://pranatpl.odisha.gov.in/fhir/StructureDefinition/abdm-readiness",
        valueString: "ABDM M1 (ABHA/HFR) Ready",
      },
      {
        url: "https://pranatpl.odisha.gov.in/fhir/StructureDefinition/abdm-ig-version",
        valueString: "M2 (HIP NRCeS FHIR R4 IG v6.5.0)",
      },
      {
        url: "https://pranatpl.odisha.gov.in/fhir/StructureDefinition/encryption-boundary",
        valueString: "Fidelius ECDH Encryption Boundary",
      },
    ],
    entry: [
      compositionEntry,
      patientEntry,
      encounterEntry,
      ...observationEntries,
      ...requestEntries,
    ],
  };
}
