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
  meta: {
    lastUpdated: string;
    profile: string[];
  };
  type: "message";
  timestamp: string;
  entry: Array<{
    fullUrl: string;
    resource: Record<string, unknown>;
  }>;
}

export function buildFhirR4Bundle(
  incident: IncidentRecord,
  hospital?: MergedHospital
): FhirBundle {
  const isoTime = new Date(incident.createdAt).toISOString();
  const profile = classifyTraumaProfile(incident.triage);
  const anonPatientId = `anon-${incident.id.toLowerCase()}`;
  const encounterId = `enc-${incident.id.toLowerCase()}`;
  const messageHeaderId = `msg-${incident.id.toLowerCase()}`;

  const standbyOrders: Array<{ code: string; display: string }> = [
    { code: "ER-RESUS", display: "Trauma Resuscitation Bay Standby" },
  ];
  if (
    incident.triage.headInjury >= 1 ||
    incident.triage.avpu >= 2 ||
    incident.triage.unconscious
  ) {
    standbyOrders.push({ code: "CT-HEAD", display: "24x7 Non-Contrast CT Head Standby" });
  }
  if (incident.triage.headInjury === 2 || incident.triage.avpu >= 2) {
    standbyOrders.push({ code: "NEURO-CONSULT", display: "Neurosurgery On-Call Alert" });
  }
  if (incident.triage.bleeding >= 2) {
    standbyOrders.push({ code: "BLOOD-MTP", display: "Blood Bank Massive Transfusion Standby" });
  }
  if (incident.triage.airwayCompromise || incident.triage.unconscious) {
    standbyOrders.push({ code: "AIRWAY-CART", display: "Difficult Airway Cart & Intubation Team" });
  }

  const entries: FhirBundle["entry"] = [
    {
      fullUrl: `urn:uuid:${messageHeaderId}`,
      resource: {
        resourceType: "MessageHeader",
        id: messageHeaderId,
        eventCoding: {
          system: "https://pranatpl.health.gov.in/fhir/events",
          code: "pre-hospital-trauma-alert",
          display: "Pre-Hospital Trauma Pre-Alert",
        },
        source: {
          name: "PranaTPL Dispatch Engine",
          endpoint: "https://pranatpl.health.gov.in/dispatch",
        },
        destination: hospital
          ? [
              {
                name: hospital.name,
                endpoint: `urn:hospital:${hospital.id}`,
              },
            ]
          : [],
        focus: [{ reference: `Encounter/${encounterId}` }],
      },
    },
    {
      fullUrl: `urn:uuid:${anonPatientId}`,
      resource: {
        resourceType: "Patient",
        id: anonPatientId,
        identifier: [
          {
            system: "https://pranatpl.health.gov.in/trauma-id",
            value: incident.id,
          },
        ],
        active: true,
        name: [{ use: "anonymous", text: `Anonymous Trauma Victim (${incident.id})` }],
        meta: {
          tag: [
            {
              system: "https://pranatpl.health.gov.in/legal-basis",
              code: "DPDP-2023-SEC-7F",
              display: "DPDP Act 2023 Section 7(f) - Medical Emergency (No Aadhaar/PII)",
            },
          ],
        },
      },
    },
    {
      fullUrl: `urn:uuid:${encounterId}`,
      resource: {
        resourceType: "Encounter",
        id: encounterId,
        status: incident.status === "DISPATCHED" ? "in-progress" : "planned",
        class: {
          system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
          code: "EMER",
          display: "emergency",
        },
        priority: {
          text: profile.label,
        },
        subject: { reference: `Patient/${anonPatientId}` },
        period: { start: isoTime },
        serviceProvider: hospital
          ? { reference: `Organization/${hospital.id}`, display: hospital.name }
          : undefined,
      },
    },
    {
      fullUrl: `urn:uuid:obs-avpu-${incident.id.toLowerCase()}`,
      resource: {
        resourceType: "Observation",
        id: `obs-avpu-${incident.id.toLowerCase()}`,
        status: "final",
        code: {
          coding: [{ system: "http://loinc.org", code: "11454-6", display: "AVPU Consciousness" }],
          text: "AVPU Consciousness Scale",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueString: AVPU_LABELS[incident.triage.avpu],
      },
    },
    {
      fullUrl: `urn:uuid:obs-bleeding-${incident.id.toLowerCase()}`,
      resource: {
        resourceType: "Observation",
        id: `obs-bleeding-${incident.id.toLowerCase()}`,
        status: "final",
        code: {
          text: "Active Hemorrhage Severity",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueString: BLEEDING_LABELS[incident.triage.bleeding],
      },
    },
    {
      fullUrl: `urn:uuid:obs-head-${incident.id.toLowerCase()}`,
      resource: {
        resourceType: "Observation",
        id: `obs-head-${incident.id.toLowerCase()}`,
        status: "final",
        code: {
          text: "Head / Spine Injury Assessment",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueString: HEAD_INJURY_LABELS[incident.triage.headInjury],
      },
    },
    {
      fullUrl: `urn:uuid:obs-helmet-${incident.id.toLowerCase()}`,
      resource: {
        resourceType: "Observation",
        id: `obs-helmet-${incident.id.toLowerCase()}`,
        status: "final",
        code: {
          text: "Helmet Protection Status",
        },
        subject: { reference: `Patient/${anonPatientId}` },
        encounter: { reference: `Encounter/${encounterId}` },
        effectiveDateTime: isoTime,
        valueBoolean: incident.triage.helmetWorn,
      },
    },
    {
      fullUrl: `urn:uuid:obs-gps-${incident.id.toLowerCase()}`,
      resource: {
        resourceType: "Observation",
        id: `obs-gps-${incident.id.toLowerCase()}`,
        status: "final",
        code: {
          text: "Crash Site GPS Coordinates",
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
  ];

  standbyOrders.forEach((order, idx) => {
    const id = `req-${incident.id.toLowerCase()}-${idx + 1}`;
    entries.push({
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
              system: "https://pranatpl.health.gov.in/fhir/standby",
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
    });
  });

  return {
    resourceType: "Bundle",
    id: `bundle-${incident.id.toLowerCase()}`,
    meta: {
      lastUpdated: isoTime,
      profile: ["http://hl7.org/fhir/R4/StructureDefinition/Bundle"],
    },
    type: "message",
    timestamp: isoTime,
    entry: entries,
  };
}
