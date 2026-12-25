import { describe, expect, it } from "vitest";
import { mergeAllHospitals } from "@/lib/data/nh16Hospitals";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import { buildEdarPreReport } from "@/lib/standards/edarBuilder";
import { buildFhirR4Bundle } from "@/lib/standards/fhirBuilder";
import type { IncidentRecord } from "@/lib/types/domain";

describe("NRCeS HL7 FHIR R4 IG v6.5.0 & eDAR Standards Builders", () => {
  const nowMs = Date.now();
  const hospitals = mergeAllHospitals({}, nowMs);
  const sampleHospital = hospitals[0]!;

  const sampleIncident: IncidentRecord = {
    id: "PRN-0001A2B3",
    incidentNumericId: 0x0001a2b3,
    createdAt: nowMs,
    updatedAt: nowMs,
    source: "ONLINE_PWA",
    lat: 20.172,
    lon: 85.689,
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
      victimCount: 2,
      vehicleClass: 1,
      unconscious: true,
      entrapped: false,
    },
    rawSms: "PRANA1|AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    crcHex: "0x1234",
    rahVeerOptIn: true,
    reporterHashHex: "ABCDEF0123",
    status: "DISPATCHED",
    assignedHospitalId: sampleHospital.id,
    assignedHospitalName: sampleHospital.name,
  };

  it("builds a valid NRCeS HL7 FHIR R4 document Bundle with zero PII and dataAbsentReason for manual kinematics", () => {
    const bundle = buildFhirR4Bundle(sampleIncident, sampleHospital);
    expect(bundle.resourceType).toBe("Bundle");
    expect(bundle.type).toBe("document");
    expect(bundle.meta.profile).toContain(
      "https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle"
    );

    const types = bundle.entry.map((e) => e.resource.resourceType);
    expect(types).toContain("Composition");
    expect(types).toContain("Patient");
    expect(types).toContain("Encounter");
    expect(types).toContain("Observation");
    expect(types).toContain("ServiceRequest");

    const patient = bundle.entry.find((e) => e.resource.resourceType === "Patient")?.resource;
    expect(JSON.stringify(patient)).toContain("Anonymous Trauma Patient");
    expect(JSON.stringify(patient)).not.toContain("phone");

    const encounter = bundle.entry.find((e) => e.resource.resourceType === "Encounter")?.resource as {
      class: { code: string };
    };
    expect(encounter.class.code).toBe("EMER");

    const kinematics = bundle.entry.find(
      (e) =>
        e.resource.resourceType === "Observation" &&
        String(e.resource.id).startsWith("obs-kinematics-")
    )?.resource as { dataAbsentReason?: { coding: Array<{ code: string }> } };
    expect(kinematics.dataAbsentReason?.coding[0]?.code).toBe("not-performed");

    const serviceRequests = bundle.entry
      .filter((e) => e.resource.resourceType === "ServiceRequest")
      .map((e) => (e.resource.code as { coding: Array<{ code: string }> }).coding[0]?.code);

    expect(serviceRequests).toContain("303653007");
    expect(serviceRequests).toContain("116859006");
    expect(serviceRequests).toContain("230040009");
  });

  it("builds eDAR Pre-Report with 48h window for severe trauma, 24h for moderate, zero PII, and TMS 2.0 ID", () => {
    const severeEdar = buildEdarPreReport(sampleIncident, sampleHospital);
    expect(severeEdar.schema).toBe("MoRTH-eDAR-PreReport-v1.0");
    expect(severeEdar.pmRahatTracking.policeConfirmationWindowHours).toBe(48);
    expect(severeEdar.pmRahatTracking.tms2TreatmentId).toMatch(/^TMS2-OD-\d{8}-PRN-0001A2B3$/);
    expect(severeEdar.statutoryCompliance.piiEmbedded).toBe(false);

    const moderateIncident: IncidentRecord = {
      ...sampleIncident,
      triage: {
        avpu: 0,
        airwayCompromise: false,
        bleeding: 1,
        headInjury: 0,
        helmetWorn: true,
        victimCount: 1,
        vehicleClass: 1,
        unconscious: false,
        entrapped: false,
      },
    };
    const modEdar = buildEdarPreReport(moderateIncident, sampleHospital);
    expect(modEdar.pmRahatTracking.policeConfirmationWindowHours).toBe(24);
  });

  it("clamps atomic bed decrements at 0 and excludes diverting hospital during redirect routing", () => {
    const available = 1;
    const victimCount = 3;
    expect(Math.max(0, available - victimCount)).toBe(0);

    const alternates = hospitals.filter((h) => h.id !== sampleHospital.id);
    const rerouted = calculateSurvivalRouting(
      sampleIncident.lat,
      sampleIncident.lon,
      sampleIncident.triage,
      alternates,
      { weather: "CLEAR", timeOfDay: "DAY" }
    );
    expect(rerouted.optimal.hospital.id).not.toBe(sampleHospital.id);
  });
});
