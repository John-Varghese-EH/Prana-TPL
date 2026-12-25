"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";

const FAILURE_MODES = [
  {
    title: "Night & Monsoon Rain Routing Limits",
    mode: "Static multipliers (1.35x rain, 1.15x night) cannot detect localized NH-16 waterlogging, unmapped roadblocks, or concealed internal bleeding without objective vitals.",
    mitigation:
      "Self-hosted Valhalla/OSRM costing profiles with live flood/roadblock edge penalties in production; conservative AIS-125 Type D ALS escalation on any altered consciousness (AVPU != Alert).",
  },
  {
    title: "Rural Zero-Signal Dead Zones & Carrier Restrictions",
    mode: "In pockets with zero 4G and zero 2G/GSM coverage, SMS queues locally until first tower acquisition. Direct SMS to 112 is restricted for BSNL subscribers in several states, and carriers block raw binary SMS (port 2948).",
    mitigation:
      "Plain-text GSM-7 Base64 P2P SMS targeting a carrier-neutral 10-digit Virtual Long Code (Jio, Airtel, Vi, BSNL compatible), plus zero-network scannable QR handoff on /triage for arriving 108 EMTs.",
  },
  {
    title: "ER Heartbeat Freshness Decay",
    mode: "Busy ER staff may skip the 2-tap capacity heartbeat during mass-casualty surges, leaving stale bed counts.",
    mitigation:
      "Automated 30-minute STALE watchdog on /board and /dispatch that visibly flags overdue facilities and dampens live bed weight back toward baseline CoERS TPL.",
  },
  {
    title: "Public Routing API Rate Limits",
    mode: "Public OSRM enforces a 1 req/s rate limit and provides no uptime SLA.",
    mitigation:
      "Server-side 10-minute route cache, 3000ms timeout, and automatic deterministic 15-waypoint Bezier fallback (OSRM_LIVE vs FALLBACK_BEZIER indicator), migrating to self-hosted OSRM/Valhalla in state deployments.",
  },
] as const;

export function FailureModesPanel() {
  return (
    <section className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]">
      <div className="border-b border-[#27272A] px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
          Operational Boundaries & Mitigation Matrix
        </h2>
        <p className="mt-0.5 text-[11px] text-[#71717A]">
          Real-world deployment failure modes and concrete engineering safeguards.
        </p>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[#27272A] md:grid-cols-2 md:divide-x md:divide-y-0">
        {FAILURE_MODES.map((item, idx) => (
          <div
            key={item.title}
            className={`p-4 ${idx >= 2 ? "md:border-t md:border-[#27272A]" : ""}`}
          >
            <h3 className="text-xs font-semibold text-[#FAFAFA]">{item.title}</h3>
            <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-[#A1A1AA]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" strokeWidth={1.75} />
              <span>{item.mode}</span>
            </p>
            <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-[#D4D4D8]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" strokeWidth={1.75} />
              <span>{item.mitigation}</span>
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
