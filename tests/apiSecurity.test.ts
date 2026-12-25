import { NextRequest } from "next/server";
import { afterEach, describe, expect, it } from "vitest";
import { POST as decodePost } from "@/app/api/sms/decode/route";
import { POST as webhookPost } from "@/app/api/sms/webhook/route";
import { POST as routeCalcPost } from "@/app/api/route-calc/route";
import {
  deriveCompactReporterHash,
  encodePranaSms,
} from "@/lib/codec/smsProtocol";

function makeValidSms(): string {
  return encodePranaSms({
    incidentId: 0x0160c0de,
    lat: 20.172,
    lon: 85.689,
    timestampSec: 1766658000,
    peakImpactG10: 140,
    deltaVKmh: 60,
    tiltDeg: 75,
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
    reporterHashBytes: deriveCompactReporterHash("api-sec-test"),
    rahVeerOptIn: true,
  });
}

describe("API Route Security & Validation", () => {
  const originalSecret = process.env.SMS_WEBHOOK_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.SMS_WEBHOOK_SECRET;
    } else {
      process.env.SMS_WEBHOOK_SECRET = originalSecret;
    }
  });

  it("rejects malformed JSON with 400 on /api/sms/decode", async () => {
    const req = new NextRequest("http://localhost/api/sms/decode", {
      method: "POST",
      body: "{bad-json",
      headers: { "Content-Type": "application/json" },
    });
    const res = await decodePost(req);
    expect(res.status).toBe(400);
  });

  it("rejects oversized body with 413 on /api/sms/decode", async () => {
    const req = new NextRequest("http://localhost/api/sms/decode", {
      method: "POST",
      body: JSON.stringify({ rawSms: "A".repeat(5000) }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await decodePost(req);
    expect(res.status).toBe(413);
  });

  it("decodes valid sms:received webhook and discards sender phone number", async () => {
    delete process.env.SMS_WEBHOOK_SECRET;
    const sms = makeValidSms();
    const req = new NextRequest("http://localhost/api/sms/webhook", {
      method: "POST",
      body: JSON.stringify({
        event: "sms:received",
        payload: {
          message: `ALERT ${sms}`,
          phoneNumber: "+91-9000000000",
        },
      }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await webhookPost(req);
    const data = (await res.json()) as { ok: boolean; senderStored: boolean };
    expect(res.status).toBe(201);
    expect(data.ok).toBe(true);
    expect(data.senderStored).toBe(false);
  });

  it("enforces SMS_WEBHOOK_SECRET when configured", async () => {
    process.env.SMS_WEBHOOK_SECRET = "test-secret-value";
    const sms = makeValidSms();
    const badReq = new NextRequest("http://localhost/api/sms/webhook", {
      method: "POST",
      body: JSON.stringify({ rawSms: sms }),
      headers: {
        "Content-Type": "application/json",
        "x-prana-webhook-secret": "wrong-secret",
      },
    });
    const badRes = await webhookPost(badReq);
    expect(badRes.status).toBe(401);

    const goodReq = new NextRequest("http://localhost/api/sms/webhook", {
      method: "POST",
      body: JSON.stringify({ rawSms: sms }),
      headers: {
        "Content-Type": "application/json",
        "x-prana-webhook-secret": "test-secret-value",
      },
    });
    const goodRes = await webhookPost(goodReq);
    expect(goodRes.status).toBe(201);
  });

  it("rejects out-of-range coordinates with 400 on /api/route-calc", async () => {
    const req = new NextRequest("http://localhost/api/route-calc", {
      method: "POST",
      body: JSON.stringify({
        crashLat: 199,
        crashLon: 85.689,
        triage: {
          avpu: 0,
          airwayCompromise: false,
          bleeding: 0,
          headInjury: 0,
          helmetWorn: true,
          victimCount: 1,
          vehicleClass: 1,
          unconscious: false,
          entrapped: false,
        },
      }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await routeCalcPost(req);
    expect(res.status).toBe(400);
  });

  it("rejects invalid triage enum values with 400 on /api/route-calc", async () => {
    const req = new NextRequest("http://localhost/api/route-calc", {
      method: "POST",
      body: JSON.stringify({
        crashLat: 20.172,
        crashLon: 85.689,
        triage: {
          avpu: 99,
          airwayCompromise: false,
          bleeding: 0,
          headInjury: 0,
          helmetWorn: true,
          victimCount: 1,
          vehicleClass: 1,
          unconscious: false,
          entrapped: false,
        },
      }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await routeCalcPost(req);
    expect(res.status).toBe(400);
  });

  it("rejects multi-byte UTF-8 payloads exceeding byte limit with 413 on /api/sms/decode", async () => {
    const req = new NextRequest("http://localhost/api/sms/decode", {
      method: "POST",
      body: JSON.stringify({ rawSms: "🚨".repeat(1200) }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await decodePost(req);
    expect(res.status).toBe(413);
  });
});
