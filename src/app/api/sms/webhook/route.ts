import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  bytesToHex,
  ChecksumMismatchError,
  decodePranaSms,
  formatIncidentCode,
  SmsProtocolError,
} from "@/lib/codec/smsProtocol";
import { mergeAllHospitals } from "@/lib/data/nh16Hospitals";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";

interface GatewayWebhookBody {
  event?: string;
  message?: string;
  rawSms?: string;
  sender?: string;
  payload?: {
    message?: string;
    phoneNumber?: string;
    receivedAt?: string;
  };
}

const MAX_BODY_BYTES = 8192;
const PRANA_PACKET_REGEX = /PRANA1\|[A-Za-z0-9+/=]{44}/;

function extractPranaPacket(text: string): string | null {
  const match = text.match(PRANA_PACKET_REGEX);
  return match ? match[0] : null;
}

function hashSenderPhone(phone: string | undefined): string | null {
  if (!phone) return null;
  const salt = process.env.SMS_SENDER_SALT || "prana-dpdp-7f-sms-v1";
  return createHash("sha256").update(`${salt}:${phone.trim()}`).digest("hex").slice(0, 16);
}

function verifyWebhookSecret(provided: string | null): boolean {
  const configured = process.env.SMS_WEBHOOK_SECRET;
  if (!configured) return true;
  if (!provided) return false;
  const a = createHash("sha256").update(configured).digest();
  const b = createHash("sha256").update(provided).digest();
  return timingSafeEqual(a, b);
}

/**
 * Inbound SMS webhook endpoint for capcom6/android-sms-gateway and direct bridge payloads.
 * Verifies optional SMS_WEBHOOK_SECRET via timing-safe digest comparison.
 */
export async function POST(req: NextRequest) {
  const providedSecret =
    req.headers.get("x-webhook-secret") ??
    req.headers.get("x-prana-webhook-secret");

  if (!verifyWebhookSecret(providedSecret)) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Invalid webhook secret." },
      { status: 401 }
    );
  }

  try {
    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, code: "PAYLOAD_TOO_LARGE", error: "Request body exceeds 8 KB limit." },
        { status: 413 }
      );
    }

    const body = JSON.parse(rawBody) as GatewayWebhookBody;
    const rawText =
      body.rawSms ?? body.message ?? body.payload?.message ?? "";

    if (!rawText || typeof rawText !== "string") {
      return NextResponse.json(
        { ok: false, error: "No SMS message text found in webhook body." },
        { status: 400 }
      );
    }

    const packetString = extractPranaPacket(rawText) ?? rawText.trim();
    const decoded = decodePranaSms(packetString);
    const hospitals = mergeAllHospitals({});
    const routing = calculateSurvivalRouting(
      decoded.packet.lat,
      decoded.packet.lon,
      decoded.packet.triage,
      hospitals,
      { weather: "CLEAR", timeOfDay: "DAY" }
    );

    const rawPhone = body.payload?.phoneNumber ?? body.sender;
    const saltedSenderHash = hashSenderPhone(rawPhone);

    return NextResponse.json(
      {
        ok: true,
        event: body.event ?? "sms:received",
        ingestChannel: "SMS_GATEWAY",
        incidentId: formatIncidentCode(decoded.packet.incidentId),
        optimalHospitalId: routing.optimal.hospital.id,
        ais125Class: routing.ambulanceType,
        crcValid: true,
        rawPacket: decoded.rawPacket,
        byteLength: decoded.byteLength,
        crcHex: decoded.crcHex,
        bitmaskHex: decoded.bitmaskHex,
        isStaleEpoch: decoded.isStaleEpoch,
        telemetrySource: decoded.telemetrySource,
        reporterHashHex: bytesToHex(decoded.packet.reporterHashBytes),
        saltedSenderHash,
        packet: {
          ...decoded.packet,
          reporterHashBytes: Array.from(decoded.packet.reporterHashBytes),
        },
        // Raw phone number is never persisted or echoed back.
        senderStored: false,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ChecksumMismatchError) {
      return NextResponse.json(
        { ok: false, code: "CRC16_MISMATCH", error: err.message },
        { status: 422 }
      );
    }
    if (err instanceof SmsProtocolError || err instanceof SyntaxError) {
      return NextResponse.json(
        { ok: false, code: "INVALID_PACKET", error: err.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
