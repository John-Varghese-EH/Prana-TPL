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
    <section className="prana-card-light p-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="shrink-0 overflow-hidden rounded-2xl border border-black/[0.08] bg-white p-2 shadow-sm dark:border-transparent">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`Offline handoff QR code for ${incidentId}`}
              width={132}
              height={132}
              className="block h-[132px] w-[132px]"
            />
          ) : (
            <div className="flex h-[132px] w-[132px] items-center justify-center text-xs text-[#52525B]">
              Generating...
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
            <QrCode className="h-3.5 w-3.5 text-[#047857] dark:text-[#34D399]" strokeWidth={1.75} />
            Offline Ambulance Handoff QR
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
            Scan with any arriving ambulance tablet or ER reader to transfer the
            exact 51-character{" "}
            <span className="font-mono-data text-[#B45309] dark:text-[#FCD34D]">
              PRANA1|
            </span>{" "}
            triage packet with zero cellular signal.
          </p>
          <div className="font-mono-data mt-2.5 truncate rounded-lg border border-black/[0.08] bg-[#F7F7FA] px-2.5 py-1.5 text-[10.5px] text-[#52525B] dark:border-white/10 dark:bg-black/40 dark:text-[#A1A1AA]">
            {rawSms}
          </div>
        </div>
      </div>
    </section>
  );
}
