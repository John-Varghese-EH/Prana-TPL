"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";

const FAILURE_MODES = [
  {
    title: "Heuristic Survival Model Parameters",
    mode: "Logistic curve constants (k, tau, beta), transfer delays (+75m neuro, +60m hemorrhage), and rain/night multipliers are illustrative heuristic parameters, not yet calibrated against an Indian trauma registry.",
    mitigation:
      "UI labels outputs as Modeled Readiness Index / Modeled Odds (heuristic), never guaranteed clinical mortality. Pilot phase calibrates weights directly against Odisha 108 and MoRTH eDAR outcome logs.",
  },
  {
    title: "Simulated vs. Live Ambulance Pickup Time (t_pickup)",
    mode: "Default routing evaluates Crash to Hospital (t_drive + t_queue + transfer penalty) because no live 108 GPS feed is connected. /dispatch includes an optional Simulate 108 Pickup toggle using seeded staging posts to demonstrate full total-time decay (t_pickup + t_drive + t_queue + Δt_transfer).",
    mitigation:
      "Demonstrates mathematically that t_pickup lowers the Readiness Index honestly while keeping hospital delta invariant. Production deployment replaces simulated staging pins with live AIS-140 GPS ambulance fleet feeds.",
  },
  {
    title: "Deliberate Human-First Capture (Sensor Gap)",
    mode: "Although the 31-byte SMS frame reserves fields for peak impact G, delta-V, and tilt, the live PWA relies on manual human triage (sending 0xFF unmeasured sentinels) instead of passive phone crash detection.",
    mitigation:
      "Intentional safeguard to prevent false-positive 108/112 alert floods caused by potholes, speed breakers, and dropped phones on Indian roads. Packet fields remain ready for validated vehicle/telematics units.",
  },
  {
    title: "ER Heartbeat Freshness & Adoption Risk",
    mode: "Busy ER staff may skip the 2-tap capacity heartbeat during mass-casualty surges, risking stale bed counts and degraded routing recommendations.",
    mitigation:
      "30-minute STALE watchdog dampens bed weight back toward baseline TPL; production ties active heartbeat freshness to PM-RAHAT referral eligibility, automated diversion prompts after unacknowledged alerts, and 108 voice-radio fallback.",
  },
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
    title: "Public Routing API Rate Limits",
    mode: "Public OSRM enforces a 1 req/s rate limit and provides no uptime SLA.",
    mitigation:
      "Server-side 10-minute route cache (live routes only, no-store on fallbacks), 3000ms timeout, and automatic deterministic 15-waypoint Bezier fallback (OSRM_LIVE vs FALLBACK_BEZIER indicator).",
  },
  {
    title: "Seeded Facility Baseline & Registry Sync",
    mode: "All 9 NH-16 hospital profiles are currently seeded baseline records for demonstration and have not been live-integrated with ABDM Health Facility Registry (HFR) APIs.",
    mitigation:
      "Documented as an explicit pilot boundary. Production onboarding imports verified facility capabilities and empanelment status from HFR and state NHM registries.",
  },
] as const;

export function FailureModesPanel() {
  return (
    <section className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]">
      <div className="border-b border-[#27272A] px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#FAFAFA]">
          Operational Boundaries &amp; Honest Limitations
        </h2>
        <p className="mt-0.5 text-[11px] text-[#71717A]">
          Real-world deployment failure modes, uncalibrated assumptions, and concrete engineering mitigations.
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
