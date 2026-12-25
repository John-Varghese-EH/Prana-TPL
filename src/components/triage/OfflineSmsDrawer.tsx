"use client";

import { useState } from "react";
import { Check, Copy, MessageSquareWarning, QrCode, Send } from "lucide-react";
import { OfflineQrModal } from "@/components/triage/OfflineQrModal";
import {
  generateSmsUri,
  GSM7_SINGLE_SEGMENT_LIMIT,
  PRANA_PACKET_BYTES,
} from "@/lib/codec/smsProtocol";
import type { TriageStrings } from "@/lib/data/i18n";

interface OfflineSmsDrawerProps {
  rawSms: string;
  crcHex: string;
  bitmaskHex: string;
  incidentId: string;
  strings: TriageStrings;
}

const DEFAULT_GATEWAY_NUMBER =
  process.env.NEXT_PUBLIC_SMS_GATEWAY_NUMBER || "+919000010812";

export function OfflineSmsDrawer({
  rawSms,
  crcHex,
  bitmaskHex,
  incidentId,
  strings,
}: OfflineSmsDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const charCount = rawSms.length;
  const remaining = Math.max(0, GSM7_SINGLE_SEGMENT_LIMIT - charCount);
  const smsUri = generateSmsUri(rawSms, DEFAULT_GATEWAY_NUMBER);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawSms);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-4">
      <div className="flex items-start gap-2.5">
        <MessageSquareWarning
          className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
          strokeWidth={1.75}
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            {strings.smsDrawerTitle}
          </h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#A1A1AA]">
            {strings.smsDrawerSubtitle}
          </p>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="mt-3 rounded-lg border border-[#27272A] bg-[#09090B] p-3"
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 font-mono-data text-[10px] tabular-nums text-[#A1A1AA]">
          <span>
            {PRANA_PACKET_BYTES} bytes | CRC-16: {crcHex}
          </span>
          <span className="text-[#10B981]">
            {charCount} / {GSM7_SINGLE_SEGMENT_LIMIT} chars (GSM-7) - {remaining} chars free
          </span>
        </div>
        <div className="font-mono-data break-all text-xs font-medium tracking-[0.02em] text-[#FAFAFA]">
          {rawSms}
        </div>
      </div>

      <div className="mt-2.5 font-mono-data text-[10.5px] text-[#A1A1AA]">
        Bitmask: <span className="text-[#FAFAFA]">{bitmaskHex}</span> | Gateway:{" "}
        <span className="text-[#FAFAFA]">{DEFAULT_GATEWAY_NUMBER}</span>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-[#71717A]">
        P2P GSM-7 SMS to carrier-neutral 10-digit gateway (Jio, Airtel, Vi, BSNL compatible)
      </p>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <a
          href={smsUri}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
          {strings.openSmsApp}
        </a>
        <button
          type="button"
          onClick={() => setQrOpen(true)}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border border-[#3F3F46] bg-[#09090B] px-3 text-xs font-semibold text-[#FAFAFA] transition-colors hover:bg-[#27272A]"
        >
          <QrCode className="h-3.5 w-3.5" strokeWidth={1.75} />
          Show Offline QR Handoff
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
              {strings.copied}
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              {strings.copyPacket}
            </>
          )}
        </button>
      </div>

      <OfflineQrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        rawSms={rawSms}
        incidentId={incidentId}
      />
    </div>
  );
}
