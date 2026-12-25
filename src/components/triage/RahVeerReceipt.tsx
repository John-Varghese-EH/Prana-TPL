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
    <div className="prana-card-dark border-[#059669]/40 p-4">
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#059669]/40 bg-[#059669]/15">
          <BadgeCheck className="h-4 w-4 text-[#34D399]" strokeWidth={1.75} />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA]">
            {strings.receiptTitle}
          </h3>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Motor Vehicles Act Section 134A Good Samaritan Protection Token
          </p>
        </div>
      </div>

      <dl className="mt-3 space-y-2 rounded-xl border border-[#27272A] bg-[#09090B] p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#71717A]">Incident ID</dt>
          <dd className="font-mono-data font-semibold text-[#FAFAFA]">{incidentId}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1 text-[#71717A]">
            <Clock className="h-3 w-3" strokeWidth={1.75} />
            UTC Timestamp
          </dt>
          <dd className="font-mono-data text-[#D4D4D8]">{iso}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1 text-[#71717A]">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
            Salted Hash
          </dt>
          <dd className="font-mono-data text-[#34D399]">{reporterHashHex}</dd>
        </div>
      </dl>
      <p className="mt-2.5 text-[11px] leading-relaxed text-[#71717A]">
        Legal basis: DPDP Act 2023 Section 7(f) - Medical Emergency. No phone number, name, or Aadhaar identifier is stored on device or server.
      </p>
    </div>
  );
}
