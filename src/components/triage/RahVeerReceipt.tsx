"use client";

import { useState } from "react";
import { BadgeCheck, Clock, Download, MapPin, Printer, ShieldCheck } from "lucide-react";
import type { TriageStrings } from "@/lib/data/i18n";

interface RahVeerReceiptProps {
  incidentId: string;
  timestampMs: number;
  lat: number;
  lon: number;
  reporterHashHex: string;
  severityLabel: string;
  rahVeerOptIn: boolean;
  strings: TriageStrings;
}

export function RahVeerReceipt({
  incidentId,
  timestampMs,
  lat,
  lon,
  reporterHashHex,
  severityLabel,
  rahVeerOptIn,
  strings,
}: RahVeerReceiptProps) {
  const [claimOptIn, setClaimOptIn] = useState(rahVeerOptIn);
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [reporterName, setReporterName] = useState("");
  const [reporterMobile, setReporterMobile] = useState("");

  const utcIso = new Date(timestampMs).toISOString();
  const istString = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(timestampMs));

  const downloadAcknowledgement = () => {
    const lines = [
      "MoRTH RAH-VEER GOOD SAMARITAN ACKNOWLEDGEMENT FORM",
      "Scheme valid through March 31, 2031 (Rs. 25,000 Award)",
      "Legal Basis: DPDP Act 2023 Section 6 (Affirmative Opt-In Consent)",
      "------------------------------------------------------------",
      `Incident ID: ${incidentId}`,
      `UTC Time: ${utcIso}`,
      `IST Time: ${istString}`,
      `GPS Coordinates: ${lat.toFixed(6)}, ${lon.toFixed(6)}`,
      `Triage Severity: ${severityLabel}`,
      `Salted Verification Hash: ${reporterHashHex}`,
      `Reporter Name (local only, never in SMS): ${reporterName.trim() || "Not provided"}`,
      `Reporter Mobile (local only, never in SMS): ${reporterMobile.trim() || "Not provided"}`,
      "Declaration: I assisted the road crash victim voluntarily and consent to presenting this record to Police/Hospital authorities under MV Act Section 134A.",
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rah-veer-acknowledgement-${incidentId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Track A: Anonymous Good Samaritan Receipt (Default) */}
      <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-start gap-2.5">
          <BadgeCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
            strokeWidth={1.75}
          />
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
              {strings.receiptTitle} (Track A - Anonymous)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
              MV Act Section 134A (G.S.R. 594(E)) Good Samaritan Proof-of-Aid
            </p>
          </div>
        </div>

        <dl className="mt-3 divide-y divide-[#27272A] rounded-lg border border-[#27272A] bg-[#09090B] text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <dt className="text-[#A1A1AA]">Incident ID</dt>
            <dd className="font-mono-data font-semibold tabular-nums text-[#FAFAFA]">
              {incidentId}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <dt className="flex items-center gap-1 text-[#A1A1AA]">
              <Clock className="h-3 w-3" strokeWidth={1.75} />
              UTC / IST Timestamp
            </dt>
            <dd className="font-mono-data text-right tabular-nums text-[#D4D4D8]">
              {utcIso} | {istString} IST
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <dt className="flex items-center gap-1 text-[#A1A1AA]">
              <MapPin className="h-3 w-3" strokeWidth={1.75} />
              GPS Coordinates
            </dt>
            <dd className="font-mono-data tabular-nums text-[#D4D4D8]">
              {lat.toFixed(5)}, {lon.toFixed(5)}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <dt className="flex items-center gap-1 text-[#A1A1AA]">
              <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
              Salted Verification Hash
            </dt>
            <dd className="font-mono-data tabular-nums text-[#10B981]">
              {reporterHashHex}
            </dd>
          </div>
        </dl>

        <p className="mt-2.5 text-[11px] leading-relaxed text-[#A1A1AA]">
          Protected under Motor Vehicles Act Section 134A: no civil or criminal
          liability; identity disclosure not mandatory. Emergency medical
          processing basis: DPDP Act 2023 Section 7(f).
        </p>
      </div>

      {/* Track B: Optional MoRTH Rah-Veer Award Opt-In */}
      <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-4">
        <label className="flex min-h-[48px] cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={claimOptIn}
            onChange={(e) => setClaimOptIn(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#059669]"
          />
          <span className="text-xs leading-relaxed text-[#FAFAFA]">
            <strong>
              Opt in for MoRTH Rah-Veer Scheme (Rs. 25,000 Good Samaritan Award)
            </strong>
            <span className="mt-0.5 block text-[11px] text-[#A1A1AA]">
              Track B (optional): Per MoRTH Rah-Veer guidelines (active through
              March 31, 2031), identity disclosure on the Police/Hospital
              Acknowledgement Form is required to claim the award. Details stay
              strictly on this device and are never embedded in the 51-char SMS
              broadcast.
            </span>
          </span>
        </label>

        {claimOptIn && (
          <div className="mt-3 space-y-3 border-t border-[#27272A] pt-3">
            <label className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-[11px] text-[#D4D4D8]">
              <input
                type="checkbox"
                checked={dpdpConsent}
                onChange={(e) => setDpdpConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#059669]"
              />
              <span>
                I give affirmative <strong>DPDP Act 2023 Section 6</strong>{" "}
                consent (separate from Section 7(f) emergency medical processing)
                to generate a local printable acknowledgement form with my name
                and mobile number.
              </span>
            </label>

            {dpdpConsent && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Full Name (local only)"
                    aria-label="Full Name for Rah-Veer Acknowledgement Form"
                    className="min-h-[48px] rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#059669] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={reporterMobile}
                    onChange={(e) => setReporterMobile(e.target.value)}
                    placeholder="Mobile Number (local only)"
                    aria-label="Mobile Number for Rah-Veer Acknowledgement Form"
                    className="min-h-[48px] rounded-lg border border-[#27272A] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#059669] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#FAFAFA] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
                  >
                    <Printer className="h-4 w-4" strokeWidth={1.75} />
                    Print Acknowledgement Form
                  </button>
                  <button
                    type="button"
                    onClick={downloadAcknowledgement}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#3F3F46] bg-[#09090B] px-4 text-xs font-semibold text-[#FAFAFA] hover:bg-[#27272A]"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.75} />
                    Download Receipt (.txt)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
