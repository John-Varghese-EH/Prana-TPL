"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import {
  deriveCompactReporterHash,
  encodePranaSms,
} from "@/lib/codec/smsProtocol";
import { NH16_DEFAULT_CRASH_PIN } from "@/lib/data/nh16Hospitals";
import { buildTraiDltAlert } from "@/lib/telecom/dltTemplate";
import { sha256SaltedHex } from "@/lib/standards/edarBuilder";
import type { IncidentRecord, TriagePayload } from "@/lib/types/domain";

interface SmsIngestModalProps {
  open: boolean;
  onClose: () => void;
  onIngest: (record: IncidentRecord) => Promise<void>;
}

interface DecodeResponse {
  ok: boolean;
  error?: string;
  code?: string;
  incidentId?: string;
  rawPacket?: string;
  byteLength?: number;
  crcHex?: string;
  bitmaskHex?: string;
  reporterHashHex?: string;
  packet?: {
    incidentId: number;
    lat: number;
    lon: number;
    timestampSec: number;
    peakImpactG10: number | null;
    deltaVKmh: number | null;
    tiltDeg: number | null;
    classifierConfidence: number;
    triage: TriagePayload;
    rahVeerOptIn: boolean;
  };
}

export function SmsIngestModal({ open, onClose, onIngest }: SmsIngestModalProps) {
  const [rawSms, setRawSms] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DecodeResponse | null>(null);

  if (!open) return null;

  const insertSample = () => {
    const sample = encodePranaSms({
      incidentId: Math.floor(10000000 + Math.random() * 89999999),
      lat: NH16_DEFAULT_CRASH_PIN.lat,
      lon: NH16_DEFAULT_CRASH_PIN.lon,
      timestampSec: Math.floor(Date.now() / 1000),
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
      reporterHashBytes: deriveCompactReporterHash("nh16-sms-ingest"),
      rahVeerOptIn: true,
    });
    setRawSms(sample);
    setResult(null);
  };

  const handleDecodeAndInject = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/sms/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawSms }),
      });
      const data = (await res.json()) as DecodeResponse;
      setResult(data);

      if (data.ok && data.packet && data.incidentId && data.rawPacket && data.crcHex) {
        const nowMs = Date.now();
        const shaDigest = await sha256SaltedHex(`${data.incidentId}:${nowMs}`);
        const record: IncidentRecord = {
          id: data.incidentId,
          incidentNumericId: data.packet.incidentId,
          createdAt: nowMs,
          updatedAt: nowMs,
          source: "SMS_INGEST",
          lat: data.packet.lat,
          lon: data.packet.lon,
          peakImpactG10: data.packet.peakImpactG10,
          deltaVKmh: data.packet.deltaVKmh,
          tiltDeg: data.packet.tiltDeg,
          classifierConfidence: data.packet.classifierConfidence,
          triage: data.packet.triage,
          rawSms: data.rawPacket,
          crcHex: data.crcHex,
          rahVeerOptIn: data.packet.rahVeerOptIn,
          reporterHashHex: shaDigest.slice(0, 16),
          status: "NEW",
        };
        await onIngest(record);
      }
    } catch {
      setResult({ ok: false, error: "Network error reaching /api/sms/decode." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/40 p-4 backdrop-blur-sm">
      <div className="prana-card-light w-full max-w-lg p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[#09090B]">
              Ingest 51-Char PRANA1| SMS
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Decodes binary packet via <code className="font-mono-data">/api/sms/decode</code>, verifies CRC-16, and injects live incident.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="prana-press rounded-lg border border-[#E4E4E7] p-1.5 text-[#52525B] hover:text-[#09090B]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="raw-sms-input"
              className="text-xs font-medium text-[#09090B]"
            >
              Raw GSM-7 SMS Packet
            </label>
            <button
              type="button"
              onClick={insertSample}
              className="text-[11px] font-medium text-[#2563EB] hover:underline"
            >
              Encode NH-16 Head Trauma Packet
            </button>
          </div>
          <textarea
            id="raw-sms-input"
            value={rawSms}
            onChange={(e) => setRawSms(e.target.value)}
            rows={2}
            placeholder="PRANA1|..."
            className="font-mono-data w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#09090B] focus:border-[#2563EB] focus:outline-none"
          />
          <div className="mt-1 flex justify-between font-mono-data text-[10px] text-[#71717A]">
            <span>Length: {rawSms.trim().length} / 51 chars</span>
            <span>Prefix required: PRANA1|</span>
          </div>
        </div>

        {result && (
          <div
            className={`mt-3 rounded-xl border p-3 text-xs ${
              result.ok
                ? "border-[#059669]/30 bg-[#ECFDF5] text-[#065F46]"
                : "border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B]"
            }`}
          >
            <div className="flex items-start gap-2">
              {result.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" strokeWidth={1.75} />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" strokeWidth={1.75} />
              )}
              <div className="min-w-0 flex-1">
                {result.ok ? (
                  <>
                    <div className="font-semibold">
                      CRC-16 Verified & Incident Injected ({result.incidentId})
                    </div>
                    <div className="mt-1 font-mono-data text-[11px]">
                      {result.byteLength} bytes | CRC {result.crcHex} | Bitmask {result.bitmaskHex}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-semibold">{result.code || "DECODE_ERROR"}</div>
                    <div className="mt-0.5">{result.error}</div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TRAI DLT P2P vs A2P Telecom Split Panel */}
        <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-[11px] sm:grid-cols-2">
          <div>
            <div className="font-mono-data text-[10px] font-semibold uppercase tracking-[0.05em] text-[#52525B]">
              Inbound Field Report (P2P GSM-7)
            </div>
            <p className="mt-0.5 leading-snug text-[#52525B]">
              51-char PRANA1| packet to carrier-neutral 10-digit Virtual Long Code
              (bypasses TRAI DLT scrubbing; Jio, Airtel, Vi, BSNL compatible).
            </p>
          </div>
          <div>
            <div className="font-mono-data text-[10px] font-semibold uppercase tracking-[0.05em] text-[#52525B]">
              Outbound ER / 108 Alert (A2P TRAI DLT -G)
            </div>
            <p className="mt-0.5 break-words font-mono-data text-[10px] leading-snug text-[#09090B]">
              {
                buildTraiDltAlert({
                  incidentId: result?.incidentId ?? "PRN-00000000",
                  hospitalShortName: "AIIMS BBSR",
                  etaMinutes: 18,
                  severity: "HEAD_NEURO",
                  prep: "CT/Neuro",
                  reference: "OD108",
                }).rendered
              }
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="prana-press rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#52525B] hover:text-[#09090B]"
          >
            Close
          </button>
          <button
            type="button"
            disabled={loading || !rawSms.trim()}
            onClick={handleDecodeAndInject}
            className="prana-press rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {loading ? "Decoding..." : "Verify CRC-16 & Inject"}
          </button>
        </div>
      </div>
    </div>
  );
}
