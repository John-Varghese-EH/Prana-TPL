"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode } from "lucide-react";

interface HandoffQrCardProps {
  rawSms: string;
  incidentId: string;
}

export function HandoffQrCard({ rawSms, incidentId }: HandoffQrCardProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(rawSms, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
      color: {
        dark: "#09090B",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [rawSms]);

  return (
    <section className="rounded-lg border border-[#27272A] bg-[#111113] p-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="shrink-0 overflow-hidden rounded-md border border-[#27272A] bg-white p-1.5">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`Offline handoff QR code for ${incidentId}`}
              width={116}
              height={116}
              className="block h-[116px] w-[116px]"
            />
          ) : (
            <div className="flex h-[116px] w-[116px] items-center justify-center text-[11px] text-[#52525B]">
              Generating...
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
            <QrCode className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
            Offline Ambulance Handoff QR
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
            Scan with any arriving ambulance tablet or ER reader to transfer the
            exact 51-character{" "}
            <span className="font-mono-data text-[#FAFAFA]">PRANA1|</span>{" "}
            triage packet with zero cellular signal.
          </p>
          <div className="font-mono-data mt-2.5 truncate rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 text-[10px] text-[#A1A1AA]">
            {rawSms}
          </div>
        </div>
      </div>
    </section>
  );
}
