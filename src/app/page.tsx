import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Building2,
  Map as MapIcon,
  ShieldAlert,
  TerminalSquare,
} from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import { NH16_HOSPITALS } from "@/lib/data/nh16Hospitals";

const WORKSPACES = [
  {
    href: "/triage",
    title: "Field Triage PWA",
    code: "WS-01",
    desc: "High-contrast obsidian dark mode mobile triage in English, Hindi, and Odia with automatic 51-character GSM-7 SMS failover and Section 134A receipt.",
    meta: "Offline-first / 31-byte binary codec",
    icon: ShieldAlert,
    accent: "text-[#DC2626] bg-[#FEF2F2] border-[#DC2626]/20",
  },
  {
    href: "/dispatch",
    title: "108/112 Dispatch Command",
    code: "WS-02",
    desc: "Real-time incident queue, SMS packet ingestion, interactive NH-16 Leaflet routing map with OSRM driving polylines, and AIS-125 ambulance assignment.",
    meta: "Live Firestore sync / Survival scoring",
    icon: MapIcon,
    accent: "text-[#2563EB] bg-[#EFF6FF] border-[#2563EB]/20",
  },
  {
    href: "/hospital",
    title: "Hospital ER Console",
    code: "WS-03",
    desc: "Two-tap ER capacity heartbeat (Green, Amber, Red), 24x7 CT and Blood Bank readiness toggles, PM-RAHAT stabilization clocks, and HL7 FHIR R4 / eDAR export.",
    meta: "9 NH-16 empaneled & feeder facilities",
    icon: Building2,
    accent: "text-[#059669] bg-[#ECFDF5] border-[#059669]/20",
  },
  {
    href: "/diagnostics",
    title: "Engineering Diagnostics",
    code: "WS-04",
    desc: "Interactive 31-byte SMS bit-field inspector, single-bit CRC-16 corruption rejection tester, and automated 3-scenario NH-16 routing verification matrix.",
    meta: "CRC-16/CCITT-FALSE / Rain + Night matrix",
    icon: TerminalSquare,
    accent: "text-[#D97706] bg-[#FFFBEB] border-[#D97706]/20",
  },
] as const;

export default function HomePage() {
  const level1Count = NH16_HOSPITALS.filter((h) => h.level.startsWith("Level 1")).length;
  const pmRahatCount = NH16_HOSPITALS.filter((h) => h.pmRahatEmpaneled).length;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B]">
      <TopNav variant="light" />

      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E4E4E7] pb-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#52525B]">
              <Activity className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
              Pre-Hospital Trauma Dispatch &amp; Survival Routing
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[#09090B] sm:text-3xl">
              PranaTPL Operational Console
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#52525B]">
              Offline-resilient pre-hospital trauma dispatch and capability-weighted
              hospital routing using a 31-byte GSM-7 binary protocol, live OSRM road
              geometry, and HL7 FHIR R4 / eDAR interoperability.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="prana-card-light px-3.5 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                Facilities
              </div>
              <div className="font-mono-data mt-0.5 text-lg font-semibold">
                {NH16_HOSPITALS.length}
              </div>
            </div>
            <div className="prana-card-light px-3.5 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                Level 1
              </div>
              <div className="font-mono-data mt-0.5 text-lg font-semibold">
                {level1Count}
              </div>
            </div>
            <div className="prana-card-light px-3.5 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#52525B]">
                PM-RAHAT
              </div>
              <div className="font-mono-data mt-0.5 text-lg font-semibold text-[#059669]">
                {pmRahatCount}
              </div>
            </div>
          </div>
        </div>

        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {WORKSPACES.map(({ href, title, code, desc, meta, icon: Icon, accent }) => (
            <Link
              key={href}
              href={href}
              className="prana-card-light prana-press group flex flex-col justify-between p-5 hover:border-[#D4D4D8]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${accent}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-data text-[11px] font-medium text-[#71717A]">
                      {code}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#09090B]">
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </div>
                <h2 className="mt-4 text-base font-semibold tracking-[-0.02em] text-[#09090B]">
                  {title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                  {desc}
                </p>
              </div>
              <div className="mt-4 border-t border-[#F4F4F5] pt-3 font-mono-data text-[11px] text-[#52525B]">
                {meta}
              </div>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}
