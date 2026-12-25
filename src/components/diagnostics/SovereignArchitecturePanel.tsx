"use client";

export function SovereignArchitecturePanel() {
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Four-Tier OSDC / NIC MeghRaj Blueprint */}
        <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]">
          <div className="border-b border-[#27272A] px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
              Four-Tier OSDC / NIC MeghRaj Migration Blueprint
            </h2>
          </div>
          <div className="divide-y divide-[#27272A] p-4 text-[11.5px] leading-relaxed text-[#A1A1AA]">
            <div className="pb-2.5">
              <strong className="text-[#FAFAFA]">Tier 1 (Field Capture):</strong>{" "}
              Offline PWA + MeitY BHASHINI Odia/Hindi voice pipeline + Odisha
              Project Rakshak first-responder network and Ama Rasta WhatsApp bridge.
            </div>
            <div className="py-2.5">
              <strong className="text-[#FAFAFA]">Tier 2 (Resilient Telecom):</strong>{" "}
              Inbound P2P GSM-7 51-char SMS to 10-digit Virtual Long Code
              (capcom6/android-sms-gateway pilot -&gt; Jasmin SMPP v3.4 trunk);
              Outbound A2P alerts over TRAI DLT -G Government headers.
            </div>
            <div className="py-2.5">
              <strong className="text-[#FAFAFA]">Tier 3 (Sovereign Core):</strong>{" "}
              Containerized Next.js (output: standalone) on Odisha State Data Centre
              (OSDC - OCAC) / NIC MeghRaj, PostgreSQL 16 + PostGIS + Redis/Socket.IO,
              self-hosted OSRM/Valhalla, and 108/112 ERSS WDT sidebar plugin.
            </div>
            <div className="pt-2.5">
              <strong className="text-[#FAFAFA]">Tier 4 (Hospital & National DPI):</strong>{" "}
              Khordha DRSC (CoERS DDHI) live TPL telemetry, PM-RAHAT TMS 2.0 + 24h/48h
              police eDAR clocks, and NHA ABDM M1 (ABHA/HFR) + M2 (HIP NRCeS FHIR R4
              IG v6.5.0 + Fidelius encryption) + M3 (HIU).
            </div>
          </div>
        </div>

        {/* Statutory & Security Compliance Checklist */}
        <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]">
          <div className="border-b border-[#27272A] px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
              Statutory & Security Compliance Checklist
            </h2>
          </div>
          <div className="divide-y divide-[#27272A] p-4 text-[11.5px] leading-relaxed text-[#A1A1AA]">
            <div className="pb-2.5">
              <strong className="text-[#FAFAFA]">CERT-In / STQC Safe-to-Host:</strong>{" "}
              Level 1 VAPT + Level 2 SHA-256 build-hash lock, 180-day centralized log
              retention, NIC/NPL NTP sync, 6-hour incident reporting.
            </div>
            <div className="py-2.5">
              <strong className="text-[#FAFAFA]">GIGW 3.0 & Accessibility:</strong>{" "}
              88 checkpoints including 50 WCAG 2.1 Level AA criteria (IS 17802 / RPwD
              Act 2016 Sec 42), 48px touch targets, 320px reflow.
            </div>
            <div className="pt-2.5">
              <strong className="text-[#FAFAFA]">Privacy & Good Samaritan:</strong>{" "}
              Dual-track MV Act Section 134A (Zero-PII default) + MoRTH Rah-Veer
              (Rs. 25,000 opt-in with DPDP Act 2023 Sec 6 consent) + DPDP Sec 7(f)
              medical emergency & Sec 8 security safeguards.
            </div>
          </div>
        </div>
      </div>

      {/* District Unit Economics & Impact Sensitivity Table */}
      <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]">
        <div className="border-b border-[#27272A] px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
            District Unit Economics & Impact Sensitivity
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#27272A] bg-[#09090B] font-mono-data text-[10px] uppercase text-[#71717A]">
              <tr>
                <th className="px-4 py-2 font-medium">Metric / Scenario</th>
                <th className="px-4 py-2 font-medium">Modeled Value</th>
                <th className="px-4 py-2 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] font-mono-data text-[11px] tabular-nums text-[#D4D4D8]">
              <tr>
                <td className="px-4 py-2 font-sans text-[#FAFAFA]">Citizen Hardware CAPEX</td>
                <td className="px-4 py-2 text-[#10B981]">Rs. 0</td>
                <td className="px-4 py-2 font-sans text-[#A1A1AA]">Software-first offline PWA</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans text-[#FAFAFA]">District Software OPEX</td>
                <td className="px-4 py-2">~Rs. 60,000 / yr</td>
                <td className="px-4 py-2 font-sans text-[#A1A1AA]">~Rs. 5,000/mo (compute + DLT SMS + OSM/OSRM)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans text-[#FAFAFA]">Optional Crash Beacon BOM</td>
                <td className="px-4 py-2">Rs. 1,473 - Rs. 1,700</td>
                <td className="px-4 py-2 font-sans text-[#A1A1AA]">ESP32 + MPU-6050 + NEO-6M + SIM800L</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans text-[#FAFAFA]">Illustrative Sensitivity (8%)</td>
                <td className="px-4 py-2">182 NH-16 / 519 Odisha</td>
                <td className="px-4 py-2 font-sans text-[#A1A1AA]">Scenario assumption (~Rs. 3,750/yr per modeled case, uncalibrated)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans text-[#FAFAFA]">Illustrative Sensitivity (13.2%)</td>
                <td className="px-4 py-2">300 NH-16 / 856 Odisha</td>
                <td className="px-4 py-2 font-sans text-[#A1A1AA]">Annual scenario band (pending 90-day eDAR calibration)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans text-[#FAFAFA]">Illustrative Sensitivity (20%)</td>
                <td className="px-4 py-2 text-[#10B981]">454 NH-16 / 1,297 Odisha</td>
                <td className="px-4 py-2 font-sans text-[#A1A1AA]">Upper scenario band (not a clinical mortality forecast)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#27272A] bg-[#09090B]/60 px-4 py-2.5 text-[11px] leading-relaxed text-[#A1A1AA]">
          <strong className="text-[#FAFAFA]">Statewide Portability:</strong>{" "}
          At ~Rs. 60,000/district/year (~Rs. 5,000/mo, Rs. 0 citizen hardware CAPEX, illustrative), any Indian state can replace{" "}
          <code className="font-mono-data text-[#D4D4D8]">src/lib/data/nh16Hospitals.ts</code>{" "}
          with its own ABDM HFR JSON or CSV hospital list (matching the{" "}
          <code className="font-mono-data text-[#D4D4D8]">HospitalFacility</code> schema) with zero routing, SMS, FHIR, or UI code changes.
        </div>
      </div>
    </section>
  );
}
