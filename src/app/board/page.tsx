"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Building2,
  Clock,
  Droplets,
  Scan,
  ShieldCheck,
} from "lucide-react";
import { useTheme } from "@/components/controls/ThemeProvider";
import { ThemeToggle } from "@/components/controls/ThemeToggle";
import { PranaLogo } from "@/components/layout/PranaLogo";
import { SyncStatusBadge } from "@/components/layout/SyncStatusBadge";
import { AVPU_LABELS } from "@/lib/data/i18n";
import { mergeAllHospitals } from "@/lib/data/nh16Hospitals";
import {
  subscribeHospitalStatuses,
  subscribeIncidents,
} from "@/lib/firebase/repository";
import { classifyTraumaProfile } from "@/lib/routing/survivalEngine";
import type { HospitalLiveStatus, IncidentRecord } from "@/lib/types/domain";

function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString("en-IN", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatAgeMin(ts: number, nowMs: number): string {
  const mins = Math.max(0, Math.floor((nowMs - ts) / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

export default function WallboardPage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [hospitalStatuses, setHospitalStatuses] = useState<
    Record<string, HospitalLiveStatus>
  >({});
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const unsubInc = subscribeIncidents((items) => setIncidents(items));
    const unsubHosp = subscribeHospitalStatuses((map) => setHospitalStatuses(map));
    const tick = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => {
      unsubInc();
      unsubHosp();
      clearInterval(tick);
    };
  }, []);

  const hospitals = useMemo(
    () => mergeAllHospitals(hospitalStatuses, nowMs ?? 0),
    [hospitalStatuses, nowMs]
  );

  const summary = useMemo(() => {
    let green = 0;
    let amber = 0;
    let red = 0;
    let openBeds = 0;
    let totalBeds = 0;
    let level1Ready = 0;
    let pmRahatCount = 0;
    for (const h of hospitals) {
      if (h.liveStatus.status === "RED") red++;
      else if (h.liveStatus.status === "AMBER") amber++;
      else green++;
      openBeds += h.liveStatus.availableTraumaBeds;
      totalBeds += h.totalTraumaBeds;
      if (h.tplScore >= 0.85 && h.liveStatus.status !== "RED") level1Ready++;
      if (h.pmRahatEmpaneled) pmRahatCount++;
    }
    const dispatched = incidents.filter((i) => i.status === "DISPATCHED").length;
    const arrived = incidents.filter((i) => i.status === "ARRIVED").length;
    return {
      green,
      amber,
      red,
      openBeds,
      totalBeds,
      level1Ready,
      pmRahatCount,
      dispatched,
      arrived,
    };
  }, [hospitals, incidents]);

  return (
    <div className="prana-wallboard-surface min-h-[100dvh] overflow-x-hidden bg-[#070709] text-[#FAFAFA]">
      <header className="prana-toolbar-dark sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
          <Link
            href="/dispatch"
            className="prana-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-[#D4D4D8] hover:text-white sm:px-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Dispatch</span>
          </Link>
          <PranaLogo variant={isDark ? "dark" : "light"} size="sm" />
          <span className="hidden rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono-data text-[10px] uppercase tracking-[0.08em] text-[#A1A1AA] md:inline">
            Operations Wallboard
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle variant={isDark ? "dark" : "light"} />
          <div className="hidden sm:block">
            <SyncStatusBadge dark={isDark} />
          </div>
          <span
            suppressHydrationWarning
            className="font-mono-data text-xs font-semibold tabular-nums text-[#FAFAFA] sm:text-sm"
          >
            {nowMs === null ? "--:--:--" : formatClock(nowMs)}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 p-3 sm:space-y-5 sm:p-5">
        {/* KPI Strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="prana-card-dark p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              Total Trauma Beds
            </div>
            <div className="font-mono-data mt-1 text-2xl font-semibold text-[#FAFAFA]">
              {summary.totalBeds}
            </div>
          </div>
          <div className="prana-card-dark p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              Available Beds
            </div>
            <div className="font-mono-data mt-1 text-2xl font-semibold text-[#34D399]">
              {summary.openBeds}
            </div>
          </div>
          <div className="prana-card-dark p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              Level-1 Ready
            </div>
            <div className="font-mono-data mt-1 text-2xl font-semibold text-[#60A5FA]">
              {summary.level1Ready}
            </div>
          </div>
          <div className="prana-card-dark p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              PM-RAHAT Empaneled
            </div>
            <div className="font-mono-data mt-1 text-2xl font-semibold text-[#34D399]">
              {summary.pmRahatCount}
            </div>
          </div>
          <div className="prana-card-dark p-4 sm:col-span-2">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
              <span>Network Trauma Beds Open</span>
              <span className="font-mono-data text-[#FAFAFA]">
                {summary.openBeds} / {summary.totalBeds} ({summary.dispatched} Dispatched)
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                style={{
                  width: `${Math.min(100, (summary.openBeds / Math.max(1, summary.totalBeds)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Hospital Readiness Matrix */}
          <section className="prana-card-dark overflow-hidden lg:col-span-8">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
                <Building2 className="h-4 w-4 text-[#34D399]" strokeWidth={1.75} />
                Facility Readiness Matrix
              </h2>
              <span className="font-mono-data text-[10px] text-[#71717A]">
                {hospitals.length} facilities tracked
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-white/[0.03] text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Facility</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium text-center">CT</th>
                    <th className="px-3 py-2.5 font-medium text-center">Blood</th>
                    <th className="px-3 py-2.5 font-medium text-right">Beds</th>
                    <th className="px-4 py-2.5 font-medium text-right">Heartbeat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {hospitals.map((h) => {
                    const statusTone =
                      h.liveStatus.status === "RED"
                        ? "border-[#DC2626]/40 bg-[#DC2626]/15 text-[#FCA5A5]"
                        : h.liveStatus.status === "AMBER"
                        ? "border-[#D97706]/40 bg-[#D97706]/15 text-[#FCD34D]"
                        : "border-[#059669]/40 bg-[#059669]/15 text-[#6EE7B7]";
                    return (
                      <tr key={h.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#FAFAFA]">
                              {h.shortName}
                            </span>
                            {h.pmRahatEmpaneled && (
                              <ShieldCheck
                                className="h-3.5 w-3.5 text-[#34D399]"
                                strokeWidth={1.75}
                              />
                            )}
                          </div>
                          <div className="text-[10px] text-[#71717A]">{h.level}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono-data text-[10px] font-semibold ${statusTone}`}
                          >
                            {h.liveStatus.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {h.liveStatus.ctOperational ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-2 py-0.5 font-mono-data text-[9.5px] font-semibold text-[#6EE7B7]">
                              <Scan className="h-3 w-3" strokeWidth={1.75} />
                              24x7 OK
                            </span>
                          ) : h.has24x7Ct ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/40 bg-[#DC2626]/15 px-2 py-0.5 font-mono-data text-[9.5px] font-semibold text-[#FCA5A5]">
                              <Scan className="h-3 w-3" strokeWidth={1.75} />
                              CT DOWN
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-mono-data text-[9.5px] font-medium text-[#A1A1AA]">
                              <Scan className="h-3 w-3" strokeWidth={1.75} />
                              NO CT
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {h.liveStatus.bloodBankReady ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-2 py-0.5 font-mono-data text-[9.5px] font-semibold text-[#6EE7B7]">
                              <Droplets className="h-3 w-3" strokeWidth={1.75} />
                              READY
                            </span>
                          ) : h.hasBloodBank ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/40 bg-[#D97706]/15 px-2 py-0.5 font-mono-data text-[9.5px] font-semibold text-[#FCD34D]">
                              <Droplets className="h-3 w-3" strokeWidth={1.75} />
                              LOW STOCK
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-mono-data text-[9.5px] font-medium text-[#A1A1AA]">
                              <Droplets className="h-3 w-3" strokeWidth={1.75} />
                              NONE
                            </span>
                          )}
                        </td>
                        <td className="font-mono-data px-3 py-2.5 text-right text-[#FAFAFA]">
                          {h.liveStatus.availableTraumaBeds}/{h.totalTraumaBeds}
                        </td>
                        <td
                          title={
                            h.isStale
                              ? "Heartbeat exceeds 30 minutes. Live bed confidence decayed toward baseline CoERS TPL."
                              : "Fresh facility capacity heartbeat."
                          }
                          className={`font-mono-data px-4 py-2.5 text-right text-[11px] ${
                            h.isStale ? "text-[#FBBF24]" : "text-[#A1A1AA]"
                          }`}
                        >
                          <span>
                            {nowMs === null
                              ? "--"
                              : formatAgeMin(h.liveStatus.lastHeartbeatAt, nowMs)}
                          </span>
                          {h.isStale && (
                            <span className="ml-1.5 rounded border border-[#D97706]/40 bg-[#D97706]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#FCD34D]">
                              STALE (&gt;30m)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Live Incident Feed */}
          <section className="prana-card-dark flex flex-col overflow-hidden lg:col-span-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#D4D4D8]">
                <Activity className="h-4 w-4 text-[#F87171]" strokeWidth={1.75} />
                Active Incident Stream
              </h2>
              <span className="font-mono-data text-[10px] text-[#71717A]">
                LIVE
              </span>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {incidents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-[#71717A]">
                  No active incidents on board.
                </div>
              ) : (
                incidents.map((inc) => {
                  const profile = classifyTraumaProfile(inc.triage);
                  return (
                    <div
                      key={inc.id}
                      className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-data text-xs font-semibold text-[#FAFAFA]">
                          {inc.id}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono-data text-[9.5px] font-semibold ${
                            profile.key === "HEAD_NEURO"
                              ? "bg-[#DC2626]/20 text-[#FCA5A5]"
                              : profile.key === "HEMORRHAGE"
                              ? "bg-[#D97706]/20 text-[#FCD34D]"
                              : "bg-[#059669]/20 text-[#6EE7B7]"
                          }`}
                        >
                          {inc.status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#A1A1AA]">
                        <span>AVPU: {AVPU_LABELS[inc.triage.avpu]}</span>
                        <span className="inline-flex items-center gap-1 font-mono-data">
                          <Clock className="h-3 w-3 text-[#F87171]" strokeWidth={1.75} />
                          {nowMs === null ? "--" : formatAgeMin(inc.createdAt, nowMs)}
                        </span>
                      </div>
                      {inc.assignedHospitalName && (
                        <div className="mt-1 truncate text-[10.5px] text-[#93C5FD]">
                          → {inc.assignedHospitalName}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
