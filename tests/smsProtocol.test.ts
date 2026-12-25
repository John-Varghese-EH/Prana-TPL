import { describe, expect, it } from "vitest";
import { computeCrc16CcittFalse } from "@/lib/codec/crc16";
import {
  ChecksumMismatchError,
  decodePranaSms,
  deriveCompactReporterHash,
  encodePranaSms,
  GSM7_SINGLE_SEGMENT_LIMIT,
  PRANA_PACKET_BYTES,
  PRANA_SMS_PREFIX,
  PRANA_SMS_TOTAL_LENGTH,
  packTriageBitmask,
  SmsProtocolError,
  UNMEASURED_SENTINEL,
  unpackTriageBitmask,
} from "@/lib/codec/smsProtocol";
import type { TriagePayload } from "@/lib/types/domain";

describe("CRC-16/CCITT-FALSE", () => {
  it("matches standard check value 0x29B1 for ASCII 123456789", () => {
    const bytes = new TextEncoder().encode("123456789");
    expect(computeCrc16CcittFalse(bytes)).toBe(0x29b1);
  });
});

describe("31-Byte / 51-Character PranaTPL SMS Protocol", () => {
  const sampleTriage: TriagePayload = {
    avpu: 3,
    airwayCompromise: true,
    bleeding: 2,
    headInjury: 2,
    helmetWorn: false,
    victimCount: 3,
    vehicleClass: 1,
    unconscious: true,
    entrapped: true,
  };

  it("round-trips triage bitmask losslessly", () => {
    const mask = packTriageBitmask(sampleTriage);
    const unpacked = unpackTriageBitmask(mask);
    expect(unpacked).toEqual(sampleTriage);
  });

  it("defaults to live UTC timestamp within 5s and encodes manual kinematics as 0xFF", () => {
    const beforeSec = Math.floor(Date.now() / 1000);
    const sms = encodePranaSms({
      incidentId: 0x0a1b2c3d,
      lat: 20.172,
      lon: 85.689,
      peakImpactG10: 145, // must be ignored and written as 0xFF for conf = 255
      deltaVKmh: 68,
      tiltDeg: 78,
      classifierConfidence: 255,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("unit-test-seed"),
      rahVeerOptIn: true,
    });
    const afterSec = Math.floor(Date.now() / 1000);

    expect(sms.startsWith(PRANA_SMS_PREFIX)).toBe(true);
    expect(sms.length).toBe(PRANA_SMS_TOTAL_LENGTH);
    expect(GSM7_SINGLE_SEGMENT_LIMIT - sms.length).toBe(109);

    const decoded = decodePranaSms(sms);
    expect(decoded.byteLength).toBe(PRANA_PACKET_BYTES);
    expect(decoded.packet.version).toBe(0x01);
    expect(decoded.packet.incidentId).toBe(0x0a1b2c3d);
    expect(decoded.packet.lat).toBeCloseTo(20.172, 6);
    expect(decoded.packet.lon).toBeCloseTo(85.689, 6);
    expect(decoded.packet.timestampSec).toBeGreaterThanOrEqual(beforeSec - 5);
    expect(decoded.packet.timestampSec).toBeLessThanOrEqual(afterSec + 5);
    expect(decoded.isStaleEpoch).toBe(false);
    expect(decoded.bytes[17]).toBe(UNMEASURED_SENTINEL);
    expect(decoded.bytes[18]).toBe(UNMEASURED_SENTINEL);
    expect(decoded.bytes[19]).toBe(UNMEASURED_SENTINEL);
    expect(decoded.packet.peakImpactG10).toBeNull();
    expect(decoded.packet.deltaVKmh).toBeNull();
    expect(decoded.packet.tiltDeg).toBeNull();
    expect(decoded.telemetrySource).toBe("HUMAN_MANUAL");
    expect(decoded.packet.classifierConfidence).toBe(255);
    expect(decoded.packet.triage).toEqual(sampleTriage);
    expect(decoded.packet.rahVeerOptIn).toBe(true);
    expect(decoded.packetCrc16).toBe(decoded.computedCrc16);
  });

  it("preserves measured IMU sensor telemetry when confidence < 255", () => {
    const sms = encodePranaSms({
      incidentId: 0x0b2c3d4e,
      lat: 20.172,
      lon: 85.689,
      peakImpactG10: 145,
      deltaVKmh: 68,
      tiltDeg: 78,
      classifierConfidence: 180,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("imu-sensor-test"),
      rahVeerOptIn: false,
    });

    const decoded = decodePranaSms(sms);
    expect(decoded.telemetrySource).toBe("IMU_SENSOR");
    expect(decoded.packet.peakImpactG10).toBe(145);
    expect(decoded.packet.deltaVKmh).toBe(68);
    expect(decoded.packet.tiltDeg).toBe(78);
    expect(decoded.isStaleEpoch).toBe(false);
  });

  it("flags stale timestamps older than 24 hours with isStaleEpoch = true", () => {
    const staleTs = Math.floor(Date.now() / 1000) - 90000;
    const sms = encodePranaSms({
      incidentId: 123456,
      lat: 20.172,
      lon: 85.689,
      timestampSec: staleTs,
      peakImpactG10: null,
      deltaVKmh: null,
      tiltDeg: null,
      classifierConfidence: 255,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("stale-test"),
      rahVeerOptIn: true,
    });

    const decoded = decodePranaSms(sms);
    expect(decoded.packet.timestampSec).toBe(staleTs);
    expect(decoded.isStaleEpoch).toBe(true);
  });

  it("rejects single-character corruption with ChecksumMismatchError", () => {
    const sms = encodePranaSms({
      incidentId: 424242,
      lat: 20.2314,
      lon: 85.7751,
      peakImpactG10: null,
      deltaVKmh: null,
      tiltDeg: null,
      classifierConfidence: 255,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("corrupt-test"),
      rahVeerOptIn: false,
    });

    // Flip a character inside the Base64 payload (index 10)
    const originalChar = sms[10]!;
    const replacementChar = originalChar === "A" ? "B" : "A";
    const corrupted = `${sms.slice(0, 10)}${replacementChar}${sms.slice(11)}`;

    expect(() => decodePranaSms(corrupted)).toThrow(ChecksumMismatchError);
  });

  it("rejects invalid prefix and truncated packets", () => {
    expect(() => decodePranaSms("INVALID|AAAA")).toThrow(SmsProtocolError);
    expect(() => decodePranaSms("PRANA1|SHORT")).toThrow(SmsProtocolError);
  });

  it("toggles Bit 0 of Byte 28 cleanly between Track A (anonymous) and Track B (Rah-Veer opt-in) with zero PII", () => {
    const base = {
      incidentId: 9876543,
      lat: 20.172,
      lon: 85.689,
      peakImpactG10: null,
      deltaVKmh: null,
      tiltDeg: null,
      classifierConfidence: 255,
      triage: sampleTriage,
      reporterHashBytes: deriveCompactReporterHash("privacy-track-test"),
    };

    const trackASms = encodePranaSms({ ...base, rahVeerOptIn: false });
    const trackBSms = encodePranaSms({ ...base, rahVeerOptIn: true });

    const decodedA = decodePranaSms(trackASms);
    const decodedB = decodePranaSms(trackBSms);

    expect(decodedA.bytes[28]! & 0x01).toBe(0);
    expect(decodedA.packet.rahVeerOptIn).toBe(false);
    expect(decodedB.bytes[28]! & 0x01).toBe(1);
    expect(decodedB.packet.rahVeerOptIn).toBe(true);
    expect(trackASms.length).toBe(51);
    expect(trackBSms.length).toBe(51);
  });
});
