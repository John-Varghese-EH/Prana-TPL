"use client";

import { useState } from "react";
import { Check, Copy, Download, X } from "lucide-react";

interface StandardsModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  filename: string;
  payload: unknown;
  onClose: () => void;
}

export function StandardsModal({
  open,
  title,
  subtitle,
  filename,
  payload,
  onClose,
}: StandardsModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const json = JSON.stringify(payload, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/40 p-4 backdrop-blur-sm">
      <div className="prana-card-light flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[#09090B]">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">{subtitle}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 font-mono-data text-[9.5px]">
              <span className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 text-[#09090B]">
                {title.includes("FHIR") ? "NRCeS FHIR R4 IG v6.5.0" : "eDAR v1.0 Schema"}
              </span>
              <span className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 text-[#09090B]">
                {title.includes("FHIR") ? "LOINC + SNOMED CT" : "DPDP Sec 7(f)"}
              </span>
              <span className="rounded border border-[#059669]/30 bg-[#ECFDF5] px-2 py-0.5 text-[#047857]">
                Zero PII Verified
              </span>
            </div>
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

        <pre className="font-mono-data mt-4 flex-1 overflow-auto rounded-xl border border-[#E4E4E7] bg-[#09090B] p-4 text-[11px] leading-relaxed text-[#E4E4E7]">
          {json}
        </pre>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="prana-press inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                Copy JSON
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="prana-press inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Download {filename}
          </button>
        </div>
      </div>
    </div>
  );
}
