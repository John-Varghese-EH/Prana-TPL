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

function extractPranaPacket(text: string): string | null {
  const start = text.indexOf(PRANA_SMS_PREFIX);
  if (start === -1) return null;
  const candidate = text.slice(start, start + PRANA_SMS_TOTAL_LENGTH).trim();
  return candidate.length === PRANA_SMS_TOTAL_LENGTH ? candidate : null;
}

/**
 * Inbound SMS webhook endpoint for Android SMS bridge integrations
 * (supports both flat { rawSms | message } and nested { payload: { message } } bodies).
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GatewayWebhookBody;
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
      // Privacy boundary: sender phone number is intentionally discarded after verification.
      senderStored: false,
    });
  } catch (err) {
    if (err instanceof ChecksumMismatchError) {
      return NextResponse.json(
        { ok: false, code: "CRC16_MISMATCH", error: err.message },
        { status: 422 }
      );
    }
    if (err instanceof SmsProtocolError) {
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
