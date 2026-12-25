import { computeCrc16CcittFalse, formatCrc16Hex } from "@/lib/codec/crc16";
import type {
  AvpuLevel,
  BleedingLevel,
  DecodedSmsResult,
  HeadInjuryLevel,
  PranaSmsPacket,
  TriagePayload,
  VehicleClass,
} from "@/lib/types/domain";

export const PRANA_SMS_PREFIX = "PRANA1|";
export const PRANA_PACKET_BYTES = 31;
export const PRANA_BASE64_LENGTH = 44;
export const PRANA_SMS_TOTAL_LENGTH = 51; // 7 prefix + 44 base64
export const GSM7_SINGLE_SEGMENT_LIMIT = 160;
export const PROTOCOL_VERSION_V1 = 0x01;
export const UNMEASURED_SENTINEL = 0xff;
export const STALE_EPOCH_SECONDS = 86400; // 24 hours

export class SmsProtocolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SmsProtocolError";
  }
}

export class ChecksumMismatchError extends SmsProtocolError {
  readonly expectedCrc: number;
  readonly actualCrc: number;

  constructor(expectedCrc: number, actualCrc: number) {
    super(
      `CRC-16 mismatch: expected ${formatCrc16Hex(expectedCrc)}, received ${formatCrc16Hex(actualCrc)}`
    );
    this.name = "ChecksumMismatchError";
    this.expectedCrc = expectedCrc;
    this.actualCrc = actualCrc;
  }
}

function clampInt(val: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, n));
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  if (!/^[A-Za-z0-9+/]{42}==$/.test(b64)) {
    throw new SmsProtocolError(
      `Invalid Base64 payload format or length (expected ${PRANA_BASE64_LENGTH} chars)`
    );
  }
  if (typeof Buffer !== "undefined") {
    const buf = Buffer.from(b64, "base64");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * 16-bit Clinical Triage Bitmask:
 * - Bits 0-1: AVPU (0=Alert, 1=Voice, 2=Pain, 3=Unresponsive)
 * - Bit 2: Airway Compromise (0/1)
 * - Bits 3-4: Severe Bleeding (0=None, 1=Moderate, 2=Severe, 3=Massive)
 * - Bits 5-6: Head/Spine Injury (0=None, 1=Suspected, 2=Severe)
 * - Bit 7: Helmet Worn (0=No/NA, 1=Yes)
 * - Bits 8-10: Victim Count (1-7)
 * - Bits 11-13: Vehicle Class (0=Pedestrian, 1=Two-Wheeler, 2=Three-Wheeler, 3=Car, 4=Heavy Vehicle)
 * - Bit 14: Unconscious (0/1)
 * - Bit 15: Entrapped (0/1)
 */
export function packTriageBitmask(triage: TriagePayload): number {
  const avpu = clampInt(triage.avpu, 0, 3);
  const airway = triage.airwayCompromise ? 1 : 0;
  const bleeding = clampInt(triage.bleeding, 0, 3);
  const head = clampInt(triage.headInjury, 0, 2);
  const helmet = triage.helmetWorn ? 1 : 0;
  const victims = clampInt(triage.victimCount, 1, 7);
  const vehicle = clampInt(triage.vehicleClass, 0, 4);
  const unconscious = triage.unconscious ? 1 : 0;
  const entrapped = triage.entrapped ? 1 : 0;

  return (
    (avpu & 0x03) |
    ((airway & 0x01) << 2) |
    ((bleeding & 0x03) << 3) |
    ((head & 0x03) << 5) |
    ((helmet & 0x01) << 7) |
    ((victims & 0x07) << 8) |
    ((vehicle & 0x07) << 11) |
    ((unconscious & 0x01) << 14) |
    ((entrapped & 0x01) << 15)
  ) & 0xffff;
}

export function unpackTriageBitmask(bitmask: number): TriagePayload {
  const mask = bitmask & 0xffff;
  const avpu = (mask & 0x03) as AvpuLevel;
  const airwayCompromise = ((mask >> 2) & 0x01) === 1;
  const bleeding = ((mask >> 3) & 0x03) as BleedingLevel;
  const rawHead = (mask >> 5) & 0x03;
  const headInjury = (rawHead > 2 ? 2 : rawHead) as HeadInjuryLevel;
  const helmetWorn = ((mask >> 7) & 0x01) === 1;
  const rawVictims = (mask >> 8) & 0x07;
  const victimCount = rawVictims === 0 ? 1 : rawVictims;
  const rawVehicle = (mask >> 11) & 0x07;
  const vehicleClass = (rawVehicle > 4 ? 4 : rawVehicle) as VehicleClass;
  const unconscious = ((mask >> 14) & 0x01) === 1;
  const entrapped = ((mask >> 15) & 0x01) === 1;

  return {
    avpu,
    airwayCompromise,
    bleeding,
    headInjury,
    helmetWorn,
    victimCount,
    vehicleClass,
    unconscious,
    entrapped,
  };
}

/**
 * Deterministic 5-byte salted hash (pure sync, works identically offline/browser/Node).
 * Used for compact SMS frame packing. For legal audit records, SHA-256 is also computed via Web Crypto.
 */
export function deriveCompactReporterHash(seed: string): Uint8Array {
  const salt = "PRANA-DPDP-7F-V1";
  const input = `${salt}:${seed}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + ((h2 << 6) >>> 0) + (h2 >>> 2);
    h2 = h2 >>> 0;
  }
  const bytes = new Uint8Array(5);
  bytes[0] = (h1 >>> 24) & 0xff;
  bytes[1] = (h1 >>> 16) & 0xff;
  bytes[2] = (h1 >>> 8) & 0xff;
  bytes[3] = h1 & 0xff;
  bytes[4] = (h2 >>> 24) & 0xff;
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, "0"))
    .join("");
}

export function encodePranaSms(
  input: Omit<PranaSmsPacket, "version" | "crc16" | "flags" | "timestampSec"> & {
    version?: number;
    flags?: number;
    timestampSec?: number;
  }
): string {
  const buffer = new ArrayBuffer(PRANA_PACKET_BYTES);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  const version = clampInt(input.version ?? PROTOCOL_VERSION_V1, 0, 255);
  const incidentId = input.incidentId >>> 0;
  const latInt = clampInt(Math.round(input.lat * 1e7), -900000000, 900000000);
  const lonInt = clampInt(Math.round(input.lon * 1e7), -1800000000, 1800000000);
  const ts = (input.timestampSec ?? Math.floor(Date.now() / 1000)) >>> 0;

  const conf = clampInt(input.classifierConfidence, 0, 255);
  // Manual human bystander input has no IMU: encode kinematics strictly as 0xFF.
  const isManual = conf === UNMEASURED_SENTINEL;
  const peakG10 =
    isManual || input.peakImpactG10 === null
      ? UNMEASURED_SENTINEL
      : clampInt(input.peakImpactG10, 0, 254);
  const deltaV =
    isManual || input.deltaVKmh === null
      ? UNMEASURED_SENTINEL
      : clampInt(input.deltaVKmh, 0, 254);
  const tilt =
    isManual || input.tiltDeg === null
      ? UNMEASURED_SENTINEL
      : clampInt(input.tiltDeg, 0, 180);

  const bitmask = packTriageBitmask(input.triage);
  const flags = ((input.flags ?? 0) & 0xfe) | (input.rahVeerOptIn ? 0x01 : 0x00);

  view.setUint8(0, version);
  view.setUint32(1, incidentId, false);
  view.setInt32(5, latInt, false);
  view.setInt32(9, lonInt, false);
  view.setUint32(13, ts, false);
  view.setUint8(17, peakG10);
  view.setUint8(18, deltaV);
  view.setUint8(19, tilt);
  view.setUint8(20, conf);
  view.setUint16(21, bitmask, false);

  for (let i = 0; i < 5; i++) {
    view.setUint8(23 + i, input.reporterHashBytes[i] ?? 0);
  }
  view.setUint8(28, flags);

  const crc16 = computeCrc16CcittFalse(bytes, 29);
  view.setUint16(29, crc16, false);

  const b64 = bytesToBase64(bytes);
  const sms = `${PRANA_SMS_PREFIX}${b64}`;
  if (sms.length !== PRANA_SMS_TOTAL_LENGTH) {
    throw new SmsProtocolError(
      `Encoded SMS length mismatch: expected ${PRANA_SMS_TOTAL_LENGTH}, got ${sms.length}`
    );
  }
  return sms;
}

export function decodePranaSms(rawInput: string): DecodedSmsResult {
  const trimmed = rawInput.trim();
  if (!trimmed.startsWith(PRANA_SMS_PREFIX)) {
    throw new SmsProtocolError(
      `Invalid prefix: expected packet starting with "${PRANA_SMS_PREFIX}"`
    );
  }
  if (trimmed.length !== PRANA_SMS_TOTAL_LENGTH) {
    throw new SmsProtocolError(
      `Invalid SMS packet length: expected ${PRANA_SMS_TOTAL_LENGTH} chars, got ${trimmed.length}`
    );
  }

  const b64 = trimmed.slice(PRANA_SMS_PREFIX.length);
  const bytes = base64ToBytes(b64);
  if (bytes.byteLength !== PRANA_PACKET_BYTES) {
    throw new SmsProtocolError(
      `Invalid binary packet length: expected ${PRANA_PACKET_BYTES} bytes, got ${bytes.byteLength}`
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const packetCrc16 = view.getUint16(29, false);
  const computedCrc16 = computeCrc16CcittFalse(bytes, 29);

  if (packetCrc16 !== computedCrc16) {
    throw new ChecksumMismatchError(computedCrc16, packetCrc16);
  }

  const version = view.getUint8(0);
  if (version !== PROTOCOL_VERSION_V1) {
    throw new SmsProtocolError(`Unsupported protocol version: 0x${version.toString(16).toUpperCase()}`);
  }

  const incidentId = view.getUint32(1, false);
  const lat = view.getInt32(5, false) / 1e7;
  const lon = view.getInt32(9, false) / 1e7;
  const timestampSec = view.getUint32(13, false);
  const rawPeakG10 = view.getUint8(17);
  const rawDeltaV = view.getUint8(18);
  const rawTilt = view.getUint8(19);
  const classifierConfidence = view.getUint8(20);
  const peakImpactG10 = rawPeakG10 === UNMEASURED_SENTINEL ? null : rawPeakG10;
  const deltaVKmh = rawDeltaV === UNMEASURED_SENTINEL ? null : rawDeltaV;
  const tiltDeg = rawTilt === UNMEASURED_SENTINEL ? null : rawTilt;
  const isStaleEpoch =
    Math.abs(Math.floor(Date.now() / 1000) - timestampSec) > STALE_EPOCH_SECONDS;
  const telemetrySource =
    classifierConfidence === UNMEASURED_SENTINEL ||
    (rawPeakG10 === UNMEASURED_SENTINEL &&
      rawDeltaV === UNMEASURED_SENTINEL &&
      rawTilt === UNMEASURED_SENTINEL)
      ? "HUMAN_MANUAL"
      : "IMU_SENSOR";
  const bitmask = view.getUint16(21, false);
  const reporterHashBytes = bytes.slice(23, 28);
  const flags = view.getUint8(28);
  const rahVeerOptIn = (flags & 0x01) === 0x01;

  return {
    packet: {
      version,
      incidentId,
      lat,
      lon,
      timestampSec,
      peakImpactG10,
      deltaVKmh,
      tiltDeg,
      classifierConfidence,
      triage: unpackTriageBitmask(bitmask),
      reporterHashBytes,
      rahVeerOptIn,
      flags,
      crc16: packetCrc16,
    },
    rawPacket: trimmed,
    byteLength: bytes.byteLength,
    computedCrc16,
    packetCrc16,
    crcHex: formatCrc16Hex(packetCrc16),
    bitmask,
    bitmaskHex: `0x${bitmask.toString(16).toUpperCase().padStart(4, "0")}`,
    bytes: Array.from(bytes),
    isStaleEpoch,
    telemetrySource,
  };
}

export function generateSmsUri(smsBody: string, recipient: string = "112"): string {
  return `sms:${recipient}?body=${encodeURIComponent(smsBody)}`;
}

export function formatIncidentCode(incidentId: number): string {
  return `PRN-${(incidentId >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
}
