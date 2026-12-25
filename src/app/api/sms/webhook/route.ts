import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  bytesToHex,
  ChecksumMismatchError,
  decodePranaSms,
  formatIncidentCode,
  PRANA_SMS_PREFIX,
  PRANA_SMS_TOTAL_LENGTH,
  SmsProtocolError,
} from "@/lib/codec/smsProtocol";

interface GatewayWebhookBody {
  event?: string;
  message?: string;
  rawSms?: string;
  payload?: {
    message?: string;
    phoneNumber?: string;
    receivedAt?: string;
  };
}

const MAX_BODY_BYTES = 8192;

function extractPranaPacket(text: string): string | null {
  const start = text.indexOf(PRANA_SMS_PREFIX);
  if (start === -1) return null;
  const candidate = text.slice(start, start + PRANA_SMS_TOTAL_LENGTH).trim();
  return candidate.length === PRANA_SMS_TOTAL_LENGTH ? candidate : null;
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
 * Inbound SMS webhook endpoint for Android SMS bridge integrations.
 * Verifies optional SMS_WEBHOOK_SECRET via timing-safe digest comparison.
 */
export async function POST(req: NextRequest) {
  if (!verifyWebhookSecret(req.headers.get("x-prana-webhook-secret"))) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Invalid webhook secret." },
      { status: 401 }
    );
  }

  try {
    const rawBody = await req.text();
    if (rawBody.length > MAX_BODY_BYTES) {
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

    return NextResponse.json({
      ok: true,
      event: body.event ?? "sms:received",
      incidentId: formatIncidentCode(decoded.packet.incidentId),
      rawPacket: decoded.rawPacket,
      byteLength: decoded.byteLength,
      crcHex: decoded.crcHex,
      bitmaskHex: decoded.bitmaskHex,
      reporterHashHex: bytesToHex(decoded.packet.reporterHashBytes),
      packet: {
        ...decoded.packet,
        reporterHashBytes: Array.from(decoded.packet.reporterHashBytes),
      },
      // Sender phone number is intentionally discarded after verification.
      senderStored: false,
    });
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
