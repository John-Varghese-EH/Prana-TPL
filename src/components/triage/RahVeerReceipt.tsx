"use client";

import { BadgeCheck, Clock, ShieldCheck } from "lucide-react";
import type { TriageStrings } from "@/lib/data/i18n";

interface RahVeerReceiptProps {
  incidentId: string;
  timestampMs: number;
  reporterHashHex: string;
  strings: TriageStrings;
}

export function RahVeerReceipt({
  incidentId,
  timestampMs,
  reporterHashHex,
  strings,
}: RahVeerReceiptProps) {
  const iso = new Date(timestampMs).toISOString();

  return (
    <div className="prana-card-light border-[#059669]/30 p-4 dark:border-[#059669]/40">
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#059669]/30 bg-[#ECFDF5] dark:border-[#059669]/40 dark:bg-[#059669]/15">
          <BadgeCheck className="h-4 w-4 text-[#047857] dark:text-[#34D399]" strokeWidth={1.75} />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {strings.receiptTitle}
          </h3>
          <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            Motor Vehicles Act Section 134A Good Samaritan Protection Token
          </p>
        </div>
      </div>

      <dl className="mt-3 space-y-2 rounded-xl border border-black/[0.08] bg-[#F7F7FA] p-3 text-xs dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#52525B] dark:text-[#71717A]">Incident ID</dt>
          <dd className="font-mono-data font-semibold text-[#09090B] dark:text-[#FAFAFA]">{incidentId}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1 text-[#52525B] dark:text-[#71717A]">
            <Clock className="h-3 w-3" strokeWidth={1.75} />
            UTC Timestamp
          </dt>
          <dd className="font-mono-data text-[#3F3F46] dark:text-[#D4D4D8]">{iso}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1 text-[#52525B] dark:text-[#71717A]">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
            Salted Hash
          </dt>
          <dd className="font-mono-data text-[#047857] dark:text-[#34D399]">{reporterHashHex}</dd>
        </div>
      </dl>
      <p className="mt-2.5 text-[11px] leading-relaxed text-[#52525B] dark:text-[#71717A]">
        Legal basis: DPDP Act 2023 Section 7(f) - Medical Emergency. No phone number, name, or Aadhaar identifier is stored on device or server.
      </p>
    </div>
  );
}
