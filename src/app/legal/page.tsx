import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  Lock,
  Scale,
  ShieldCheck,
  Stethoscope,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "Legal, Privacy & Compliance | PranaTPL",
  description:
    "Privacy notice, DPDP Act 2023 Section 7(f) legal basis, Motor Vehicles Act Section 134A Good Samaritan note, medical disclaimer, terms of use, and attributions for PranaTPL.",
};

const SECTIONS = [
  { id: "privacy", label: "Privacy Notice", icon: Lock },
  { id: "good-samaritan", label: "Good Samaritan (134A)", icon: ShieldCheck },
  { id: "medical-disclaimer", label: "Medical Disclaimer", icon: Stethoscope },
  { id: "terms", label: "Terms of Use", icon: Scale },
  { id: "standards", label: "Standards & Attribution", icon: FileText },
  { id: "security", label: "Security & Contact", icon: AlertTriangle },
] as const;

export default function LegalPage() {
  const repoUrl =
    process.env.NEXT_PUBLIC_GITHUB_URL ||
    "https://github.com/John-Varghese-EH/Prana-TPL";

  return (
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 md:pb-12">
        <header className="mb-8 border-b border-black/[0.08] pb-6 dark:border-white/[0.08]">
          <div className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
            Legal &amp; Compliance
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            Privacy, Terms &amp; Clinical Notices
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
            Clear documentation of how PranaTPL handles emergency data, protects
            bystander privacy, supports Indian legal frameworks, and sets
            boundaries for clinical decision support.
          </p>
          <p className="mt-2 font-mono-data text-[11px] text-[#71717A]">
            Last updated: December 26, 2026
          </p>
        </header>

        {/* Mobile horizontal jump links */}
        <nav
          aria-label="Legal sections"
          className="mb-6 flex gap-2 overflow-x-auto pb-2 lg:hidden"
        >
          {SECTIONS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="shrink-0 rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-xs font-medium text-[#09090B] hover:bg-[#F7F7FA] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#FAFAFA]"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[240px_1fr]">
          {/* Desktop sticky table of contents */}
          <aside className="hidden lg:sticky lg:top-20 lg:block">
            <nav aria-label="Legal directory" className="space-y-1">
              {SECTIONS.map(({ id, label, icon: Icon }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#52525B] transition-colors hover:bg-black/[0.04] hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:bg-white/[0.06] dark:hover:text-[#FAFAFA]"
                >
                  <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{label}</span>
                </a>
              ))}
            </nav>
          </aside>

          {/* Legal content */}
          <div className="space-y-6">
            <section
              id="privacy"
              className="prana-card-light scroll-mt-20 p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <Lock aria-hidden="true" className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold tracking-tight">
                  1. Privacy Notice (DPDP Act, 2023)
                </h2>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                <p>
                  PranaTPL processes minimal emergency incident telemetry under{" "}
                  <strong>Section 7(f) of the Digital Personal Data Protection Act, 2023</strong>{" "}
                  (responding to a medical emergency involving a threat to life
                  or immediate health).
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-[13.5px]">
                  <li>
                    <strong>Zero PII by design:</strong> The app does not collect
                    or store victim or reporter names, phone numbers, email
                    addresses for triage reports, or Aadhaar identifiers.
                  </li>
                  <li>
                    <strong>Salted one-way hashes:</strong> When an SMS gateway
                    webhook includes a sender number or when a reporter opts in
                    to a receipt, only a truncated salted SHA-256 hash is kept.
                    The raw phone number is discarded in memory and never echoed
                    or saved.
                  </li>
                  <li>
                    <strong>Local-first storage:</strong> Preferences (theme and
                    language) and offline queued reports live in your browser{" "}
                    <code className="rounded bg-black/[0.05] px-1 py-0.5 font-mono-data text-[12px] dark:bg-white/[0.08]">
                      localStorage
                    </code>
                    . When Firebase is configured by the deploying operator,
                    anonymized incident and hospital capacity records sync via
                    Cloud Firestore rules that enforce field allowlists and block
                    client-side deletes.
                  </li>
                  <li>
                    <strong>Location permission:</strong> GPS coordinates are
                    requested only when you explicitly tap Use My GPS. You may
                    decline and select a highway corridor pin instead.
                  </li>
                  <li>
                    <strong>Voice input:</strong> Optional voice triage uses
                    browser speech capabilities only when activated by you. No
                    continuous background audio recording is performed.
                  </li>
                </ul>
              </div>
            </section>

            <section
              id="good-samaritan"
              className="prana-card-light scroll-mt-20 p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold tracking-tight">
                  2. Good Samaritan Protection (MV Act Section 134A)
                </h2>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                <p>
                  Bystanders who report a crash may optionally enable the{" "}
                  <strong>Good Samaritan Receipt</strong> (Rah-Veer Proof-of-Aid).
                  This generates a timestamped reference containing only the
                  anonymous Incident ID, UTC timestamp, and salted digest hash.
                </p>
                <p>
                  This receipt is designed to support documentation principles
                  associated with <strong>Section 134A of the Motor Vehicles Act, 1988</strong>{" "}
                  and Supreme Court guidelines protecting Good Samaritans from
                  unnecessary harassment. It is an informational timestamp token
                  and does not constitute formal legal advice or a government
                  certificate unless verified by an authorized agency.
                </p>
              </div>
            </section>

            <section
              id="medical-disclaimer"
              className="prana-card-light scroll-mt-20 p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <Stethoscope aria-hidden="true" className="h-4 w-4 text-[#DC2626]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold tracking-tight">
                  3. Medical Disclaimer &amp; Decision Support Notice
                </h2>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                <p>
                  <strong>Always call 108 or 112 in a real emergency.</strong>{" "}
                  PranaTPL is a software prototype and assistive coordination
                  platform. It is not a certified medical device, does not
                  provide medical diagnosis, and does not replace trained
                  paramedics, emergency physicians, or official government
                  dispatch systems.
                </p>
                <p>
                  Hospital capability scores, queue wait estimates, weather
                  multipliers, and routing recommendations are provided to assist
                  human operators. Every dispatch action requires explicit
                  human confirmation via the arm-and-confirm lock in Dispatch
                  Command.
                </p>
              </div>
            </section>

            <section
              id="terms"
              className="prana-card-light scroll-mt-20 p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <Scale aria-hidden="true" className="h-4 w-4 text-[#52525B] dark:text-[#A1A1AA]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold tracking-tight">
                  4. Terms of Use &amp; Acceptable Conduct
                </h2>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                <p>
                  By accessing or deploying PranaTPL, you agree to use it only
                  for lawful emergency coordination, evaluation, or authorized
                  training demonstrations.
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-[13.5px]">
                  <li>
                    Do not submit intentionally false emergency alerts to live
                    services, attempt to bypass CRC-16 validation or webhook
                    authentication, or overload API endpoints.
                  </li>
                  <li>
                    The service is provided on an &ldquo;as is&rdquo; basis
                    without warranties of uninterrupted uptime or real-time
                    traffic accuracy. When external routing (OSRM) is
                    unavailable, the platform automatically falls back to
                    deterministic road-curvature estimation.
                  </li>
                  <li>
                    Any deploying organization is responsible for verifying
                    hospital readiness data, configuring production secrets
                    (such as <code className="rounded bg-black/[0.05] px-1 py-0.5 font-mono-data text-[12px] dark:bg-white/[0.08]">SMS_WEBHOOK_SECRET</code>),
                    and completing applicable clinical and regulatory reviews
                    prior to live public deployment.
                  </li>
                </ul>
              </div>
            </section>

            <section
              id="standards"
              className="prana-card-light scroll-mt-20 p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <FileText aria-hidden="true" className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold tracking-tight">
                  5. Standards, Licenses &amp; Attribution
                </h2>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                <ul className="list-disc space-y-1.5 pl-5 text-[13.5px]">
                  <li>
                    <strong>Interoperability formats:</strong> Generated JSON
                    exports follow HL7 FHIR R4 Bundle structures and eDAR-style
                    pre-report schemas for demonstration and integration testing.
                  </li>
                  <li>
                    <strong>Map data &amp; tiles:</strong> Map data &copy;
                    OpenStreetMap contributors; basemap tiles &copy; CARTO.
                  </li>
                  <li>
                    <strong>Driving geometry:</strong> Live route geometry is
                    optionally proxied from the public OSRM service with
                    deterministic Haversine fallback.
                  </li>
                  <li>
                    <strong>Software license:</strong> PranaTPL source code is
                    released under the Apache License, Version 2.0 in the
                    project repository.
                  </li>
                </ul>
              </div>
            </section>

            <section
              id="security"
              className="prana-card-light scroll-mt-20 p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle aria-hidden="true" className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold tracking-tight">
                  6. Security, Vulnerability Reporting &amp; Contact
                </h2>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                <p>
                  Security controls include HTTP Strict Transport Security
                  (HSTS), Content Security Policy (CSP), frame-ancestors
                  protection, UTF-8 byte-bounded API payloads, CRC-16/CCITT-FALSE
                  packet integrity verification, timing-safe webhook secret
                  comparison, and strict Firestore schema validation rules.
                </p>
                <p>
                  To report a security issue, data concern, or license inquiry,
                  open a report through the official project repository:
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="prana-press inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#F7F7FA] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-black/[0.06] dark:border-white/[0.12] dark:bg-[#18181D] dark:text-[#FAFAFA] dark:hover:bg-[#222228]"
                  >
                    Open GitHub Repository
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                  <Link
                    href="/diagnostics"
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Verify security &amp; codec checks in Diagnostics
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
