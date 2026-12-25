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
    <div className="rounded-lg border border-[#27272A] bg-[#111113] p-4">
      <div className="flex items-start gap-2.5">
        <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={1.75} />
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            {strings.receiptTitle}
          </h3>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            Motor Vehicles Act Section 134A Good Samaritan Protection Token
          </p>
        </div>
      </div>

      <dl className="mt-3 divide-y divide-[#27272A] rounded-md border border-[#27272A] bg-[#09090B] text-xs">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <dt className="text-[#71717A]">Incident ID</dt>
          <dd className="font-mono-data font-semibold tabular-nums text-[#FAFAFA]">{incidentId}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <dt className="flex items-center gap-1 text-[#71717A]">
            <Clock className="h-3 w-3" strokeWidth={1.75} />
            UTC Timestamp
          </dt>
          <dd className="font-mono-data tabular-nums text-[#D4D4D8]">{iso}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <dt className="flex items-center gap-1 text-[#71717A]">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
            Salted Hash
          </dt>
          <dd className="font-mono-data tabular-nums text-[#10B981]">{reporterHashHex}</dd>
        </div>
      </dl>
      <p className="mt-2.5 text-[10.5px] leading-relaxed text-[#52525B]">
        Legal basis: DPDP Act 2023 Section 7(f) - Medical Emergency. No phone number, name, or Aadhaar identifier is stored on device or server.
      </p>
    </div>
  );
}
