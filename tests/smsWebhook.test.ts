import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as webhookPost } from "@/app/api/sms/webhook/route";
import { deriveCompactReporterHash, encodePranaSms } from "@/lib/codec/smsProtocol";
import { buildTraiDltAlert } from "@/lib/telecom/dltTemplate";
import type { TriagePayload } from "@/lib/types/domain";

const sampleTriage: TriagePayload = {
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

describe("SMS Webhook Ingress & TRAI DLT Template", () => {
  it("accepts capcom6/android-sms-gateway payload, passes CRC-16, and hashes phone number", async () => {
    const sms = encodePranaSms({
      incidentId: 0x051a2b3c,
      lat: 20.172,
      lon: 85.689,
      peakImpactG10: null,
      deltaVKmh: null,
      tiltDeg: null,
      classifierConfidence: 255,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("webhook-test"),
      rahVeerOptIn: false,
    });

    const rawPhone = "+91-9876543210";
    const req = new NextRequest("http://localhost/api/sms/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "sms:received",
        payload: {
          message: `SOS ${sms}`,
          phoneNumber: rawPhone,
        },
      }),
    });

    const res = await webhookPost(req);
    expect(res.status).toBe(201);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.ok).toBe(true);
    expect(json.crcValid).toBe(true);
    expect(json.ingestChannel).toBe("SMS_GATEWAY");
    expect(json.senderStored).toBe(false);
    expect(typeof json.saltedSenderHash).toBe("string");
    expect(JSON.stringify(json)).not.toContain(rawPhone);
    expect(json.optimalHospitalId).toBe("aiims-bhubaneswar");
    expect(json.ais125Class).toBe("TYPE_D_ALS");
  });

  it("returns HTTP 422 on corrupted SMS CRC-16 checksum", async () => {
    const sms = encodePranaSms({
      incidentId: 0x01112222,
      lat: 20.172,
      lon: 85.689,
      peakImpactG10: null,
      deltaVKmh: null,
      tiltDeg: null,
      classifierConfidence: 255,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("corrupt-webhook"),
      rahVeerOptIn: false,
    });
    const flipped = `${sms.slice(0, 12)}${sms[12] === "A" ? "B" : "A"}${sms.slice(13)}`;

    const req = new NextRequest("http://localhost/api/sms/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rawSms: flipped }),
    });

    const res = await webhookPost(req);
    expect(res.status).toBe(422);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.ok).toBe(false);
    expect(json.code).toBe("CRC16_MISMATCH");
  });

  it("builds a compliant TRAI DLT -G outbound template (>=30% fixed text, <=40 char vars)", () => {
    const result = buildTraiDltAlert({
      incidentId: "PRN-051A2B3C",
      hospitalShortName: "AIIMS BBSR",
      etaMinutes: 24,
      severity: "HEAD_NEURO",
      prep: "CT/Neuro",
      reference: "OD108",
    });

    expect(result.compliant).toBe(true);
    expect(result.fixedCharRatio).toBeGreaterThanOrEqual(0.3);
    expect(result.maxVariableLength).toBeLessThanOrEqual(40);
    expect(result.rendered).toContain("GOVT-OD-108 ALERT:");
  });
});
