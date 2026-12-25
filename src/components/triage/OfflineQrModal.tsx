"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode, X } from "lucide-react";

interface OfflineQrModalProps {
  open: boolean;
  onClose: () => void;
  rawSms: string;
  incidentId: string;
}

export function OfflineQrModal({
  open,
  onClose,
  rawSms,
  incidentId,
}: OfflineQrModalProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(rawSms, {
      errorCorrectionLevel: "M",
      margin: 3,
      width: 320,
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
  }, [open, rawSms]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Offline QR handoff for ${incidentId}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[#27272A] bg-[#18181B] p-5 text-[#FAFAFA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#FAFAFA]" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold">Offline QR Handoff</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR handoff dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
          Scan with any arriving 108 EMT tablet or ER reader when 4G and GSM
          signal are unavailable.
        </p>

        <div className="mt-4 flex justify-center rounded-xl bg-white p-3">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`QR code encoding ${rawSms}`}
              width={240}
              height={240}
              className="block h-[240px] w-[240px]"
            />
          ) : (
            <div className="flex h-[240px] w-[240px] items-center justify-center text-xs text-[#52525B]">
              Generating QR...
            </div>
          )}
        </div>

        <div className="mt-3 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5">
          <div className="mb-1 flex items-center justify-between font-mono-data text-[10px] text-[#71717A]">
            <span>{incidentId}</span>
            <span>{rawSms.length} / 160 chars</span>
          </div>
          <div className="font-mono-data break-all text-[11px] font-medium text-[#FAFAFA]">
            {rawSms}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#FAFAFA] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
              Packet Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" strokeWidth={1.75} />
              Copy Packet
            </>
          )}
        </button>
      </div>
    </div>
  );
}
