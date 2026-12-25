"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  Building2,
  Languages,
  Map as MapIcon,
  Radio,
  ShieldAlert,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import {
  deriveCompactReporterHash,
  encodePranaSms,
} from "@/lib/codec/smsProtocol";
import { LANGUAGE_OPTIONS } from "@/lib/data/i18n";
import {
  mergeAllHospitals,
  NH16_DEFAULT_CRASH_PIN,
  NH16_HOSPITALS,
} from "@/lib/data/nh16Hospitals";
import {
  subscribeHospitalStatuses,
  subscribeIncidents,
} from "@/lib/firebase/repository";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import type { HospitalLiveStatus, IncidentRecord } from "@/lib/types/domain";

const BENCHMARK_HEAD_TRAUMA = {
  avpu: 3 as const,
  airwayCompromise: true,
  bleeding: 1 as const,
  headInjury: 2 as const,
  helmetWorn: false,
  victimCount: 1,
  vehicleClass: 1 as const,
  unconscious: true,
  entrapped: false,
};

const PIPELINE_STEPS = [
  {
    num: "01",
    title: "Zero-Data Field Capture",
    body: "Responders triage in 8 Indian languages using high-contrast tiles. When 4G drops, the packet compresses to 31 bytes and rides inside a single 51-character GSM-7 SMS with CRC-16 verification.",
    spec: "31 bytes | 51 chars | 8 languages",
  },
  {
    num: "02",
    title: "Capability-Weighted Routing",
    body: "Dispatch skips nearest-building routing and calculates expected time to definitive care using live CT, neurosurgery, and blood bank readiness, plus monsoon rain and night multipliers.",
    spec: "T_def + Logistic S | AIS-125 ALS/BLS",
  },
  {
    num: "03",
    title: "Pre-Arrival ER Readiness",
    body: "Receiving emergency rooms toggle GREEN, AMBER, or RED capacity in two taps, track PM-RAHAT stabilization windows, and inspect HL7 FHIR R4 and eDAR pre-report bundles.",
    spec: "HL7 FHIR R4 | eDAR | DPDP Sec 7(f)",
  },
] as const;

const PACKET_SEGMENTS = [
  { label: "VER", bytes: "1B", tone: "bg-[#27272D] text-[#D4D4D8]" },
  { label: "ID", bytes: "4B", tone: "bg-[#1E3A8A]/70 text-[#BFDBFE]" },
  { label: "GPS LAT/LON", bytes: "8B", tone: "bg-[#065F46]/70 text-[#A7F3D0]" },
  { label: "UTC", bytes: "4B", tone: "bg-[#27272D] text-[#D4D4D8]" },
  { label: "G/DV", bytes: "4B", tone: "bg-[#78350F]/70 text-[#FDE68A]" },
  { label: "TRIAGE", bytes: "2B", tone: "bg-[#7F1D1D]/80 text-[#FECACA]" },
  { label: "HASH+FLG", bytes: "6B", tone: "bg-[#27272D] text-[#D4D4D8]" },
  { label: "CRC16", bytes: "2B", tone: "bg-[#059669]/80 text-[#ECFDF5]" },
] as const;

export default function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [hospitalStatuses, setHospitalStatuses] = useState<
    Record<string, HospitalLiveStatus>
  >({});

  useEffect(() => {
    const unsubInc = subscribeIncidents((items) => setIncidents(items));
    const unsubHosp = subscribeHospitalStatuses((map) => setHospitalStatuses(map));
    return () => {
      unsubInc();
      unsubHosp();
    };
  }, []);

  const hospitals = useMemo(
    () => mergeAllHospitals(hospitalStatuses, Date.now()),
    [hospitalStatuses]
  );

  const benchmarkRouting = useMemo(
    () =>
      calculateSurvivalRouting(
        NH16_DEFAULT_CRASH_PIN.lat,
        NH16_DEFAULT_CRASH_PIN.lon,
        BENCHMARK_HEAD_TRAUMA,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      ),
    [hospitals]
  );

  const sampleSms = useMemo(
    () =>
      encodePranaSms({
        incidentId: 0x0160a4f2,
        lat: NH16_DEFAULT_CRASH_PIN.lat,
        lon: NH16_DEFAULT_CRASH_PIN.lon,
        timestampSec: 1766658000,
        peakImpactG10: 145,
        deltaVKmh: 64,
        tiltDeg: 76,
        classifierConfidence: 255,
        triage: BENCHMARK_HEAD_TRAUMA,
        reporterHashBytes: deriveCompactReporterHash("pranatpl-showcase"),
        rahVeerOptIn: true,
      }),
    []
  );

  const erCounts = useMemo(() => {
    let green = 0;
    let amber = 0;
    let red = 0;
    for (const h of hospitals) {
      if (h.liveStatus.status === "RED") red++;
      else if (h.liveStatus.status === "AMBER") amber++;
      else green++;
    }
    return { green, amber, red };
  }, [hospitals]);

  const level1Count = NH16_HOSPITALS.filter((h) => h.level.startsWith("Level 1")).length;
  const pmRahatCount = NH16_HOSPITALS.filter((h) => h.pmRahatEmpaneled).length;
  const dispatchedCount = incidents.filter((i) => i.status === "DISPATCHED").length;

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        fullMotion: "(prefers-reduced-motion: no-preference)",
      },
      (context) => {
        const { reduceMotion } = context.conditions as {
          reduceMotion: boolean;
        };
        if (reduceMotion) return;

        // Hero entrance
        gsap.from(".hero-reveal", {
          y: 22,
          autoAlpha: 0,
          duration: 0.72,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
        });

        // Subtle scroll-linked parallax on the hero console preview
        gsap.to(".hero-preview-plane", {
          y: -26,
          scale: 0.985,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero-stage",
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });

        // Pipeline cards staggered reveal on scroll
        gsap.from(".pipeline-card", {
          y: 28,
          autoAlpha: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".pipeline-band",
            start: "top 82%",
            once: true,
          },
        });

        // 31-byte packet segment scrub reveal
        gsap.from(".byte-seg", {
          y: 16,
          scale: 0.94,
          autoAlpha: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".packet-band",
            start: "top 82%",
            once: true,
          },
        });

        // Animated survival progress bars
        gsap.from(".bar-fill", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.85,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".console-band",
            start: "top 82%",
            once: true,
          },
        });

        // Operations bento reveal
        gsap.from(".bento-item", {
          y: 24,
          autoAlpha: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".console-band",
            start: "top 80%",
            once: true,
          },
        });
      }
    );

    return () => mm.revert();
  }, []);

  return (
    <div ref={rootRef} className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B]">
      <TopNav variant="light" />

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {/* Stage 1: Hero */}
        <section className="hero-stage grid grid-cols-1 items-center gap-10 pb-16 pt-10 lg:grid-cols-12 lg:pb-24 lg:pt-14">
          <div className="lg:col-span-7">
            <span className="hero-reveal inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-[11px] font-medium text-[#52525B] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <Radio className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
              Pre-Hospital Trauma Dispatch &amp; Survival Routing
            </span>

            <h1 className="hero-reveal mt-5 text-[clamp(2.25rem,5vw,3.8rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-[#09090B]">
              Route trauma to survival, not the nearest door.
            </h1>

            <p className="hero-reveal mt-4 max-w-xl text-[15.5px] leading-relaxed text-[#52525B]">
              PranaTPL replaces dead-zone voice calls and blind distance routing with a
              31-byte SMS failover protocol, real-time ER capability scoring, and
              pre-arrival HL7 FHIR R4 / eDAR alerts.
            </p>

            <div className="hero-reveal mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/triage"
                className="prana-press group inline-flex items-center gap-2.5 rounded-full bg-[#09090B] py-2 pl-5 pr-2 text-xs font-semibold text-white shadow-sm hover:bg-[#18181B]"
              >
                Open Field Triage
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
              </Link>
              <Link
                href="/dispatch"
                className="prana-press group inline-flex items-center gap-2.5 rounded-full border border-black/[0.1] bg-white py-2 pl-5 pr-2 text-xs font-semibold text-[#09090B] shadow-sm hover:bg-[#FAFAFA]"
              >
                Launch Dispatch Map
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
              </Link>
            </div>

            <div className="hero-reveal mt-7 flex flex-wrap items-center gap-2 text-[11px] text-[#52525B]">
              <Languages className="h-3.5 w-3.5 text-[#09090B]" strokeWidth={1.75} />
              <span>8 supported triage languages:</span>
              <span className="font-medium text-[#09090B]">
                {LANGUAGE_OPTIONS.map((l) => l.nativeLabel).join(" · ")}
              </span>
            </div>
          </div>

          {/* Right hardware preview plane */}
          <div className="hero-preview-plane hero-reveal prana-tray-dark lg:col-span-5">
            <div className="prana-card-dark p-5 text-[#FAFAFA]">
              <div className="flex items-center justify-between">
                <span className="font-mono-data text-[10px] font-medium uppercase tracking-[0.08em] text-[#A1A1AA]">
                  Live Benchmark · Rain + Night
                </span>
                <span className="rounded-full border border-[#059669]/35 bg-[#059669]/15 px-2 py-0.5 font-mono-data text-[10px] font-semibold text-[#34D399]">
                  +{benchmarkRouting.minutesSaved.toFixed(0)} min
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-[#D97706]/30 bg-[#D97706]/10 p-3">
                  <div className="text-[10px] uppercase tracking-[0.05em] text-[#FCD34D]">
                    Nearest Door
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold">
                    {benchmarkRouting.naiveNearest.hospital.shortName}
                  </div>
                  <div className="font-mono-data mt-2 text-2xl font-semibold text-[#FBBF24]">
                    {(benchmarkRouting.naiveNearest.survivalScore * 100).toFixed(1)}%
                  </div>
                  <div className="font-mono-data text-[10px] text-[#A1A1AA]">
                    T_def {benchmarkRouting.naiveNearest.tDefMin.toFixed(0)} min
                  </div>
                </div>

                <div className="rounded-2xl border border-[#2563EB]/40 bg-[#2563EB]/15 p-3">
                  <div className="text-[10px] uppercase tracking-[0.05em] text-[#93C5FD]">
                    PranaTPL Optimal
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold">
                    {benchmarkRouting.optimal.hospital.shortName}
                  </div>
                  <div className="font-mono-data mt-2 text-2xl font-semibold text-[#FAFAFA]">
                    {(benchmarkRouting.optimal.survivalScore * 100).toFixed(1)}%
                  </div>
                  <div className="font-mono-data text-[10px] text-[#93C5FD]">
                    T_def {benchmarkRouting.optimal.tDefMin.toFixed(0)} min
                  </div>
                </div>
              </div>

              <div className="mt-3.5 rounded-xl border border-white/[0.08] bg-[#070709] px-3 py-2.5">
                <div className="mb-1 flex justify-between font-mono-data text-[9.5px] uppercase tracking-[0.06em] text-[#71717A]">
                  <span>GSM-7 Failover Frame</span>
                  <span className="text-[#34D399]">51 / 160 chars</span>
                </div>
                <div className="font-mono-data truncate text-[11px] text-[#FCD34D]">
                  {sampleSms}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stage 2: 3-Step Pipeline */}
        <section className="pipeline-band py-10 lg:py-14">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-data text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#71717A]">
                System Architecture
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#09090B]">
                Three stages from crash site to CT bay
              </h2>
            </div>
            <p className="text-xs text-[#52525B]">
              Works end-to-end online or with zero cellular data.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PIPELINE_STEPS.map((step) => (
              <div key={step.num} className="pipeline-card prana-tray-light">
                <div className="prana-card-light flex h-full flex-col justify-between p-5">
                  <div>
                    <span className="font-mono-data text-xs font-semibold text-[#DC2626]">
                      {step.num}
                    </span>
                    <h3 className="mt-2.5 text-base font-semibold tracking-[-0.02em] text-[#09090B]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#52525B]">
                      {step.body}
                    </p>
                  </div>
                  <div className="mt-5 border-t border-black/[0.06] pt-3 font-mono-data text-[10.5px] text-[#71717A]">
                    {step.spec}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Stage 3: 31-Byte Packet Anatomy Band */}
        <section className="packet-band py-10 lg:py-14">
          <div className="prana-tray-dark">
            <div className="prana-card-dark p-6 text-[#FAFAFA] sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono-data text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#FCD34D]">
                    Binary SMS Protocol
                  </p>
                  <h2 className="mt-1 text-xl font-semibold tracking-[-0.025em] sm:text-2xl">
                    31 bytes carry the entire clinical picture
                  </h2>
                </div>
                <Link
                  href="/diagnostics"
                  className="prana-press inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:bg-white/[0.12]"
                >
                  Inspect CRC-16 Tester
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {PACKET_SEGMENTS.map((seg) => (
                  <div
                    key={seg.label}
                    className={`byte-seg rounded-xl border border-white/10 px-3 py-3 text-center ${seg.tone}`}
                  >
                    <div className="font-mono-data text-xs font-semibold">
                      {seg.bytes}
                    </div>
                    <div className="mt-1 font-mono-data text-[9.5px] tracking-[0.04em] opacity-85">
                      {seg.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#070709] px-4 py-3 font-mono-data text-xs text-[#FCD34D]">
                <span className="break-all">{sampleSms}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Stage 4: Live Operations Console Bento */}
        <section className="console-band py-10 lg:py-14">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-data text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#71717A]">
                Live Operations Console
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#09090B]">
                Launch any workspace
              </h2>
            </div>

            <div className="prana-tray-light grid grid-cols-3 gap-1.5 self-start sm:self-auto">
              <div className="rounded-[18px] bg-white px-4 py-2 shadow-sm">
                <div className="text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                  Active
                </div>
                <div className="font-mono-data text-lg font-semibold">
                  {incidents.length}
                </div>
              </div>
              <div className="rounded-[18px] bg-white px-4 py-2 shadow-sm">
                <div className="text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                  Level 1
                </div>
                <div className="font-mono-data text-lg font-semibold">
                  {level1Count}
                </div>
              </div>
              <div className="rounded-[18px] bg-white px-4 py-2 shadow-sm">
                <div className="text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                  PM-RAHAT
                </div>
                <div className="font-mono-data text-lg font-semibold text-[#059669]">
                  {pmRahatCount}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Field Triage */}
            <div className="bento-item prana-tray-dark lg:col-span-7">
              <Link
                href="/triage"
                className="prana-card-dark prana-press group flex h-full flex-col justify-between p-6 text-[#FAFAFA]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DC2626]/30 bg-[#DC2626]/15 text-[#F87171]">
                      <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono-data rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] text-[#D4D4D8]">
                      8 Languages · Offline PWA
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em]">
                    Field Triage Responder
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#A1A1AA]">
                    Dark-mode one-handed triage in English, Hindi, Odia, Tamil,
                    Malayalam, Telugu, Kannada, and Bengali with instant SMS failover.
                  </p>
                </div>
                <div className="mt-5 flex justify-end">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] py-1.5 pl-4 pr-1.5 text-xs font-semibold text-[#09090B]">
                    Open Triage
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#09090B]/10 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                  </span>
                </div>
              </Link>
            </div>

            {/* Dispatch Command */}
            <div className="bento-item prana-tray-light lg:col-span-5">
              <Link
                href="/dispatch"
                className="prana-card-light prana-press group flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#2563EB]/20 bg-[#EFF6FF] text-[#2563EB]">
                      <MapIcon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono-data rounded-full border border-black/[0.06] bg-[#F7F7FA] px-2.5 py-1 text-[10px] text-[#52525B]">
                      {dispatchedCount} dispatched
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em]">
                    108/112 Dispatch Command
                  </h3>
                  <div className="mt-3 space-y-2">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="text-[#52525B]">Naive Nearest</span>
                        <span className="font-mono-data font-medium text-[#B45309]">
                          {(benchmarkRouting.naiveNearest.survivalScore * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                        <div
                          className="bar-fill h-full rounded-full bg-[#D97706]"
                          style={{
                            width: `${Math.min(100, benchmarkRouting.naiveNearest.survivalScore * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-semibold text-[#09090B]">PranaTPL Optimal</span>
                        <span className="font-mono-data font-semibold text-[#2563EB]">
                          {(benchmarkRouting.optimal.survivalScore * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                        <div
                          className="bar-fill h-full rounded-full bg-[#2563EB]"
                          style={{
                            width: `${Math.min(100, benchmarkRouting.optimal.survivalScore * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex justify-end">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#2563EB] py-1.5 pl-4 pr-1.5 text-xs font-semibold text-white">
                    Open Map
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                  </span>
                </div>
              </Link>
            </div>

            {/* Hospital ER */}
            <div className="bento-item prana-tray-light lg:col-span-7">
              <Link
                href="/hospital"
                className="prana-card-light prana-press group flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#059669]/20 bg-[#ECFDF5] text-[#059669]">
                      <Building2 className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/20 bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-semibold text-[#047857]">
                      <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                      HL7 FHIR R4 &amp; eDAR
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em]">
                    Hospital ER Console
                  </h3>
                  <div className="mt-3">
                    <div className="mb-1.5 flex justify-between font-mono-data text-[11px] text-[#52525B]">
                      <span>Live ER Capacity ({hospitals.length} facilities)</span>
                      <span>
                        <strong className="text-[#059669]">{erCounts.green}G</strong>{" "}
                        <strong className="text-[#D97706]">{erCounts.amber}A</strong>{" "}
                        <strong className="text-[#DC2626]">{erCounts.red}R</strong>
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
                      <div
                        className="bar-fill h-full bg-[#059669]"
                        style={{ width: `${(erCounts.green / hospitals.length) * 100}%` }}
                      />
                      <div
                        className="bar-fill h-full bg-[#D97706]"
                        style={{ width: `${(erCounts.amber / hospitals.length) * 100}%` }}
                      />
                      <div
                        className="bar-fill h-full bg-[#DC2626]"
                        style={{ width: `${(erCounts.red / hospitals.length) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex justify-end">
                  <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-[#F7F7FA] py-1.5 pl-4 pr-1.5 text-xs font-semibold text-[#09090B]">
                    Open Console
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.06] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                  </span>
                </div>
              </Link>
            </div>

            {/* Diagnostics */}
            <div className="bento-item prana-tray-light lg:col-span-5">
              <Link
                href="/diagnostics"
                className="prana-card-light prana-press group flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#D97706]/25 bg-[#FFFBEB] text-[#D97706]">
                      <TerminalSquare className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono-data rounded-full border border-black/[0.06] bg-[#F7F7FA] px-2.5 py-1 text-[10px] text-[#52525B]">
                      CRC-16/CCITT
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em]">
                    Engineering Diagnostics
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#52525B]">
                    Inspect every bit of the 31-byte SMS frame, test single-char corruption
                    rejection, and run the 3-scenario routing matrix.
                  </p>
                </div>
                <div className="mt-5 flex justify-end">
                  <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-[#F7F7FA] py-1.5 pl-4 pr-1.5 text-xs font-semibold text-[#09090B]">
                    Run Suite
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.06] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
