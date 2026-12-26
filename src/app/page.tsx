"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Activity,
  ArrowUpRight,
  Building2,
  Languages,
  Map as MapIcon,
  Radio,
  ShieldAlert,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { LiveWorkspacePreview } from "@/components/landing/LiveWorkspacePreview";
import { LandingNavbar } from "@/components/layout/LandingNavbar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LANGUAGE_OPTIONS } from "@/lib/data/i18n";

const BG_VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260511_230229_7c9bc431-46cf-489a-948d-e8144d8eb5d4.mp4";

const FLOW_STEPS = [
  {
    step: "01",
    title: "Capture in seconds",
    desc: "Anyone on scene taps six clear icon tiles in 8 languages. No login needed. If internet drops, it compresses into a 51-character SMS.",
    icon: Radio,
  },
  {
    step: "02",
    title: "Match a ready hospital",
    desc: "Instead of sending to the nearest building, routing checks ER beds, CT scan, blood bank status, rain, night delays, and transfer time.",
    icon: Activity,
  },
  {
    step: "03",
    title: "Alert the ER before arrival",
    desc: "The receiving hospital gets a live arrival countdown, prep checklist, and standard handover files ready before the ambulance pulls in.",
    icon: ShieldCheck,
  },
] as const;

const WORKSPACES = [
  {
    href: "/triage",
    title: "Field Triage",
    desc: "High-contrast obsidian screen for bystanders and EMTs. Works in 8 languages with zero login and automatic SMS backup.",
    meta: "Offline PWA · QR handoff",
    icon: ShieldAlert,
    tone: "text-[#DC2626] bg-[#FEF2F2] border-[#DC2626]/20",
  },
  {
    href: "/dispatch",
    title: "Dispatch Command",
    desc: "Live map comparing nearest vs ready hospitals, rain and night multipliers, SMS ingestion, and lock-to-dispatch.",
    meta: "OSRM + 15-pt Bezier fallback",
    icon: MapIcon,
    tone: "text-[#2563EB] bg-[#EFF6FF] border-[#2563EB]/20",
  },
  {
    href: "/hospital",
    title: "Hospital ER Console",
    desc: "Two-tap capacity status, CT and blood bank readiness toggles, accept/redirect referrals, and FHIR / eDAR JSON export.",
    meta: "PM-RAHAT 24h/48h clocks",
    icon: Building2,
    tone: "text-[#059669] bg-[#ECFDF5] border-[#059669]/20",
  },
  {
    href: "/diagnostics",
    title: "Diagnostics & Wallboard",
    desc: "Inspect the 31-byte SMS frame, test CRC-16 corruption rejection, hit the live SMS webhook, or open /board TV view.",
    meta: "36/36 automated tests",
    icon: TerminalSquare,
    tone: "text-[#D97706] bg-[#FFFBEB] border-[#D97706]/20",
  },
] as const;

export default function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".hero-stagger", {
        y: 22,
        autoAlpha: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.from(".preview-lift", {
        y: 28,
        autoAlpha: 0,
        duration: 0.75,
        ease: "power3.out",
        delay: 0.2,
        clearProps: "transform",
      });

      gsap.from(".flow-step", {
        y: 18,
        autoAlpha: 0,
        duration: 0.55,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".flow-grid",
          start: "top 86%",
          once: true,
        },
      });

      gsap.from(".ws-card", {
        y: 22,
        autoAlpha: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".ws-grid",
          start: "top 85%",
          once: true,
        },
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]"
    >
      <LandingNavbar />

      {/* Full-bleed Looping Video Hero (matches #09090B seamlessly with screen blending) */}
      <section className="prana-hero-obsidian relative flex min-h-[520px] w-full flex-col justify-end overflow-hidden sm:h-[78svh] sm:max-h-[700px] sm:min-h-[580px]">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            className="h-[88%] w-[96%] max-w-[1160px] translate-x-0 -translate-y-[8%] object-cover object-center opacity-95 mix-blend-screen [filter:contrast(1.18)_brightness(0.92)] [mask-image:radial-gradient(ellipse_58%_56%_at_50%_52%,black_34%,rgba(0,0,0,0.5)_65%,transparent_94%)] [-webkit-mask-image:radial-gradient(ellipse_58%_56%_at_50%_52%,black_34%,rgba(0,0,0,0.5)_65%,transparent_94%)] sm:w-[88%] sm:translate-x-[18%] sm:translate-y-[4%]"
            src={BG_VIDEO}
          />
        </div>

        {/* Subtle directional scrims tinted to #09090B so top, left, and bottom blend invisibly */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090B]/85 via-[#09090B]/25 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#09090B] via-[#09090B]/50 via-45% to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#09090B] via-[#09090B]/40 to-transparent"
        />

        {/* Bottom-left editorial copy aligned with navbar logo */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-14 pt-24 sm:px-6 sm:pb-16 sm:pt-28">
          <div className="max-w-xl text-left">
            <h1
              className="hero-stagger text-[clamp(2.15rem,9vw,4.35rem)] font-normal leading-[1.03] tracking-[-0.03em] text-white"
              style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
            >
              Route crash victims to <em className="italic">ready</em> emergency
              care.
            </h1>

            <p className="hero-stagger mt-3.5 max-w-md text-[14.5px] leading-relaxed text-white/80">
              Live dispatch weighted by ER beds, CT, and blood bank readiness.
              When mobile data drops, a{" "}
              <code className="whitespace-nowrap rounded-md border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono-data text-[12px] text-white backdrop-blur-sm">
                51-char SMS
              </code>{" "}
              still reaches 108/112.
            </p>

            <div className="hero-stagger mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/triage"
                className="prana-btn-white prana-press group inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)]"
              >
                Open Field Triage
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2}
                />
              </Link>
              <Link
                href="/dispatch"
                className="liquid-glass prana-press inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Launch Dispatch Map
              </Link>
            </div>

            <div className="hero-stagger mt-4 inline-flex flex-wrap items-center gap-2.5 text-[11.5px] text-white/65">
              <Languages className="h-3.5 w-3.5 text-white/85" strokeWidth={1.75} />
              <span>No login required</span>
              <span aria-hidden="true" className="text-white/35">
                ·
              </span>
              <span>{LANGUAGE_OPTIONS.length} languages</span>
              <span aria-hidden="true" className="text-white/35">
                ·
              </span>
              <span>Zero PII stored</span>
            </div>
          </div>
        </div>
      </section>

      {/* Obsidian-to-canvas fade band extending behind the vertical center of the preview card */}
      <div className="prana-hero-to-canvas w-full pb-12 pt-2 sm:pb-16 sm:pt-4">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <section className="preview-lift relative z-20 -mt-6 sm:-mt-8">
            <div className="prana-tray-light mx-auto max-w-6xl backdrop-blur-md ring-1 ring-white/20 dark:ring-0">
              <LiveWorkspacePreview />
            </div>
          </section>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-2 sm:px-6 sm:pt-4">
        {/* 3-Step Flow */}
        <section className="flow-grid pb-16 sm:pb-20">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {FLOW_STEPS.map(({ step, title, desc, icon: Icon }) => (
              <div
                key={step}
                className="flow-step prana-squircle rounded-2xl border border-black/[0.07] bg-white/80 p-5 backdrop-blur-sm dark:border-white/[0.09] dark:bg-[#141418]/90"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-data text-[11px] font-semibold tracking-[0.06em] text-[#71717A]">
                    STEP {step}
                  </span>
                  <Icon
                    className="h-4 w-4 text-[#2563EB]"
                    strokeWidth={1.75}
                  />
                </div>
                <h2 className="mt-3 text-[15px] font-semibold tracking-[-0.02em] text-[#09090B] dark:text-[#FAFAFA]">
                  {title}
                </h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4 Workspaces Grid */}
        <section className="ws-grid pb-12">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#09090B] dark:text-[#FAFAFA]">
                Connected Workspaces
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Real-time multi-device state across bystanders, dispatchers, and
                emergency rooms.
              </p>
            </div>
            <Link
              href="/board"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Control-Room Wallboard
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {WORKSPACES.map(({ href, title, desc, meta, icon: Icon, tone }) => (
              <div key={href} className="ws-card prana-tray-light">
                <Link
                  href={href}
                  className="prana-card-light prana-press group flex h-full flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${tone}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.75} />
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-[#71717A] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#09090B] dark:group-hover:text-[#FAFAFA]"
                        strokeWidth={1.75}
                      />
                    </div>
                    <h3 className="mt-4 text-base font-semibold tracking-[-0.02em] text-[#09090B] dark:text-[#FAFAFA]">
                      {title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                      {desc}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-black/[0.06] pt-3 font-mono-data text-[11px] text-[#71717A] dark:border-white/[0.08]">
                    {meta}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
