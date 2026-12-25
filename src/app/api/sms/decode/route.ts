import { NextRequest, NextResponse } from "next/server";
import {
  bytesToHex,
  ChecksumMismatchError,
  decodePranaSms,
  formatIncidentCode,
  SmsProtocolError,
} from "@/lib/codec/smsProtocol";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { rawSms?: string };
    if (!body?.rawSms || typeof body.rawSms !== "string") {
      return NextResponse.json(
        { ok: false, error: "Request body must include rawSms string." },
        { status: 400 }
      );
    }

    const decoded = decodePranaSms(body.rawSms);
    return NextResponse.json({
      ok: true,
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
      bytes: decoded.bytes,
    });
  } catch (err) {
    if (err instanceof ChecksumMismatchError) {
      return NextResponse.json(
        {
          ok: false,
          code: "CRC16_MISMATCH",
          error: err.message,
        },
        { status: 422 }
      );
    }
    if (err instanceof SmsProtocolError) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_PACKET",
          error: err.message,
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Failed to decode SMS packet." },
      { status: 500 }
    );
  }
}
