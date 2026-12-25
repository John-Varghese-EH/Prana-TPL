import { describe, expect, it } from "vitest";
import { mergeAllHospitals } from "@/lib/data/nh16Hospitals";
import { buildEdarPreReport } from "@/lib/standards/edarBuilder";
import { buildFhirR4Bundle } from "@/lib/standards/fhirBuilder";
import type { IncidentRecord } from "@/lib/types/domain";

describe("HL7 FHIR R4 & eDAR Standards Builders", () => {
  const sampleHospital = mergeAllHospitals({}, 1766658000000)[0]!;
  const sampleIncident: IncidentRecord = {
    id: "PRN-0001A2B3",
    incidentNumericId: 0x0001a2b3,
    createdAt: 1766658000000,
    updatedAt: 1766658000000,
    source: "ONLINE_PWA",
    lat: 20.172,
    lon: 85.689,
    peakImpactG10: 120,
    deltaVKmh: 55,
    tiltDeg: 70,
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

  it("builds a valid HL7 FHIR R4 message Bundle without PII", () => {
    const bundle = buildFhirR4Bundle(sampleIncident, sampleHospital);
    expect(bundle.resourceType).toBe("Bundle");
    expect(bundle.type).toBe("message");

    const types = bundle.entry.map((e) => e.resource.resourceType);
    expect(types).toContain("MessageHeader");
    expect(types).toContain("Patient");
    expect(types).toContain("Encounter");
    expect(types).toContain("Observation");
    expect(types).toContain("ServiceRequest");

    const serviceRequests = bundle.entry
      .filter((e) => e.resource.resourceType === "ServiceRequest")
      .map((e) => (e.resource.code as { coding: Array<{ code: string }> }).coding[0]?.code);

    expect(serviceRequests).toContain("CT-HEAD");
    expect(serviceRequests).toContain("BLOOD-MTP");
    expect(serviceRequests).toContain("AIRWAY-CART");
  });

  it("builds eDAR Pre-Report with DPDP Act 2023 Section 7(f) and 48h PM-RAHAT window", () => {
    const edar = buildEdarPreReport(sampleIncident, sampleHospital);
    expect(edar.incidentId).toBe(sampleIncident.id);
    expect(edar.policeConfirmationStatus).toBe("PENDING");
    expect(edar.pmRahatWindowHours).toBe(48);
    expect(edar.receivingHospitalId).toBe(sampleHospital.id);
    expect(edar.dataProtection.legalBasis).toBe(
      "DPDP Act 2023 Section 7(f) - Medical Emergency"
    );
    expect(edar.dataProtection.piiStored).toBe(false);
    expect(edar.dataProtection.rahVeerOptIn).toBe(true);
  });
});
