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
    <div className="prana-card-light border-[#D97706]/35 p-4 dark:border-[#D97706]/40">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D97706]/30 bg-[#FFFBEB] dark:border-[#D97706]/35 dark:bg-[#D97706]/15">
          <MessageSquareWarning className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {strings.smsDrawerTitle}
          </h3>
          <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            {strings.smsDrawerSubtitle}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-[#D97706]/25 bg-[#FFFBEB] p-3 dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="font-mono-data break-all text-[13px] font-medium tracking-[0.02em] text-[#B45309] dark:text-[#FCD34D]">
          {rawSms}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-black/[0.08] bg-[#F7F7FA] px-2.5 py-2 dark:border-[#27272A] dark:bg-[#09090B]/70">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">
            Payload
          </div>
          <div className="font-mono-data text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {PRANA_PACKET_BYTES} bytes
          </div>
        </div>
        <div className="rounded-lg border border-black/[0.08] bg-[#F7F7FA] px-2.5 py-2 dark:border-[#27272A] dark:bg-[#09090B]/70">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">
            CRC-16
          </div>
          <div className="font-mono-data text-xs font-semibold text-[#047857] dark:text-[#34D399]">
            {crcHex}
          </div>
        </div>
        <div className="rounded-lg border border-black/[0.08] bg-[#F7F7FA] px-2.5 py-2 dark:border-[#27272A] dark:bg-[#09090B]/70">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">
            Bitmask
          </div>
          <div className="font-mono-data text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {bitmaskHex}
          </div>
        </div>
        <div className="rounded-lg border border-black/[0.08] bg-[#F7F7FA] px-2.5 py-2 dark:border-[#27272A] dark:bg-[#09090B]/70">
          <div className="text-[10px] uppercase tracking-[0.04em] text-[#71717A]">
            GSM-7 Left
          </div>
          <div className="font-mono-data text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {remaining} chars
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a
          href={smsUri}
          className="prana-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D97706] px-4 text-sm font-semibold text-[#09090B] hover:bg-[#F59E0B]"
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
          {strings.openSmsApp}
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="prana-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-black/[0.1] bg-[#F7F7FA] px-4 text-sm font-semibold text-[#09090B] hover:bg-black/[0.06] dark:border-[#3F3F46] dark:bg-[#27272A] dark:text-[#FAFAFA] dark:hover:bg-[#3F3F46]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#047857] dark:text-[#34D399]" strokeWidth={1.75} />
              {strings.copied}
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" strokeWidth={1.75} />
              {strings.copyPacket}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
