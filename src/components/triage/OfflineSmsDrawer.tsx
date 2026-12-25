"use client";

import { useState } from "react";
import { Check, Copy, MessageSquareWarning, Send } from "lucide-react";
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
  strings: TriageStrings;
}

export function OfflineSmsDrawer({
  rawSms,
  crcHex,
  bitmaskHex,
  strings,
}: OfflineSmsDrawerProps) {
  const [copied, setCopied] = useState(false);
  const remaining = GSM7_SINGLE_SEGMENT_LIMIT - rawSms.length;
  const smsUri = generateSmsUri(rawSms, "112");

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
    <div className="rounded-lg border border-[#27272A] bg-[#111113] p-4">
      <div className="flex items-start gap-2.5">
        <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" strokeWidth={1.75} />
        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            {strings.smsDrawerTitle}
          </h3>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            {strings.smsDrawerSubtitle}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-md border border-[#27272A] bg-[#09090B] p-2.5">
        <div className="font-mono-data break-all text-xs font-medium tracking-[0.02em] text-[#FAFAFA]">
          {rawSms}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 divide-x divide-[#27272A] rounded-md border border-[#27272A] bg-[#09090B]">
        <div className="px-2.5 py-2">
          <div className="text-[9px] uppercase tracking-[0.06em] text-[#71717A]">
            Payload
          </div>
          <div className="font-mono-data text-xs font-semibold tabular-nums text-[#FAFAFA]">
            {PRANA_PACKET_BYTES}B
          </div>
        </div>
        <div className="px-2.5 py-2">
          <div className="text-[9px] uppercase tracking-[0.06em] text-[#71717A]">
            CRC-16
          </div>
          <div className="font-mono-data text-xs font-semibold tabular-nums text-[#10B981]">
            {crcHex}
          </div>
        </div>
        <div className="px-2.5 py-2">
          <div className="text-[9px] uppercase tracking-[0.06em] text-[#71717A]">
            Bitmask
          </div>
          <div className="font-mono-data text-xs font-semibold tabular-nums text-[#FAFAFA]">
            {bitmaskHex}
          </div>
        </div>
        <div className="px-2.5 py-2">
          <div className="text-[9px] uppercase tracking-[0.06em] text-[#71717A]">
            GSM-7 Left
          </div>
          <div className="font-mono-data text-xs font-semibold tabular-nums text-[#FAFAFA]">
            {remaining}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={smsUri}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#FAFAFA] px-3 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
          {strings.openSmsApp}
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-3 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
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
    </div>
  );
}
