"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Ambulance,
  CheckCircle2,
  Crosshair,
  MapPin,
  Radio,
  RotateCcw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { LanguagePicker } from "@/components/controls/LanguagePicker";
import { TactileSwitch } from "@/components/controls/TactileSwitch";
import { TopNav } from "@/components/layout/TopNav";
import { HandoffQrCard } from "@/components/triage/HandoffQrCard";
import { OfflineSmsDrawer } from "@/components/triage/OfflineSmsDrawer";
import { RahVeerReceipt } from "@/components/triage/RahVeerReceipt";
import { TriageTileGrid } from "@/components/triage/TriageTileGrid";
import {
  bytesToHex,
  decodePranaSms,
  deriveCompactReporterHash,
  encodePranaSms,
  formatIncidentCode,
} from "@/lib/codec/smsProtocol";
import { TRIAGE_I18N } from "@/lib/data/i18n";
import { NH16_DEFAULT_CRASH_PIN } from "@/lib/data/nh16Hospitals";
import {
  flushOfflineQueue,
  queueOfflineIncident,
  upsertIncident,
} from "@/lib/firebase/repository";
import {
  classifyTraumaProfile,
  determineAis125Ambulance,
} from "@/lib/routing/survivalEngine";
import { sha256SaltedHex } from "@/lib/standards/edarBuilder";
import type {
  IncidentRecord,
  LanguageCode,
  TriagePayload,
} from "@/lib/types/domain";

const INITIAL_TRIAGE: TriagePayload = {
  avpu: 3,
  airwayCompromise: true,
  bleeding: 2,
  headInjury: 2,
  helmetWorn: false,
  victimCount: 1,
  vehicleClass: 1,
  unconscious: true,
  entrapped: false,
};

export default function TriagePage() {
  const [lang, setLang] = useState<LanguageCode>("en");
  const [triage, setTriage] = useState<TriagePayload>(INITIAL_TRIAGE);
  const [lat, setLat] = useState<number>(NH16_DEFAULT_CRASH_PIN.lat);
  const [lon, setLon] = useState<number>(NH16_DEFAULT_CRASH_PIN.lon);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsSource, setGpsSource] = useState<"NH16_PIN" | "DEVICE_GPS">("NH16_PIN");
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [browserOnline, setBrowserOnline] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [rahVeerOptIn, setRahVeerOptIn] = useState(true);

  const [incidentNumericId, setIncidentNumericId] = useState<number>(0x01604821);
  const [packetTsSec, setPacketTsSec] = useState<number>(1766658000);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<IncidentRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const strings = TRIAGE_I18N[lang];
  const isOfflineMode = !browserOnline || simulateOffline;

  const liveProfile = useMemo(() => classifyTraumaProfile(triage), [triage]);
  const liveAmbulance = useMemo(() => determineAis125Ambulance(triage), [triage]);

  useEffect(() => {
    setBrowserOnline(navigator.onLine);
    setPacketTsSec(Math.floor(Date.now() / 1000));
    setIncidentNumericId(Math.floor(10000000 + Math.random() * 89999999));

    try {
      const savedLang = window.localStorage.getItem("prana_tpl_lang");
      if (savedLang && savedLang in TRIAGE_I18N) {
        setLang(savedLang as LanguageCode);
      }
    } catch {
      // ignore storage errors
    }

    const handleOnline = () => {
      setBrowserOnline(true);
      flushOfflineQueue().catch(() => {});
    };
    const handleOffline = () => setBrowserOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const requestGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError("Geolocation unavailable in this browser. Using corridor pin.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLon(pos.coords.longitude);
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        setGpsSource("DEVICE_GPS");
      },
      () => {
        setGpsError("GPS permission denied or signal weak. Corridor pin retained.");
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 10000 }
    );
  }, []);

  const livePacket = useMemo(() => {
    const hashBytes = deriveCompactReporterHash(`bystander-${incidentNumericId}`);
    const rawSms = encodePranaSms({
      incidentId: incidentNumericId,
      lat,
      lon,
      timestampSec: packetTsSec,
      peakImpactG10: 120,
      deltaVKmh: 54,
      tiltDeg: 72,
      classifierConfidence: 255,
      triage,
      reporterHashBytes: hashBytes,
      rahVeerOptIn,
    });
    const decoded = decodePranaSms(rawSms);
    return {
      rawSms,
      crcHex: decoded.crcHex,
      bitmaskHex: decoded.bitmaskHex,
      compactHashHex: bytesToHex(hashBytes),
      incidentId: formatIncidentCode(incidentNumericId),
    };
  }, [incidentNumericId, lat, lon, packetTsSec, rahVeerOptIn, triage]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    const nowMs = Date.now();

    try {
      const shaDigest = await sha256SaltedHex(`${livePacket.incidentId}:${nowMs}`);
      const record: IncidentRecord = {
        id: livePacket.incidentId,
        incidentNumericId,
        createdAt: nowMs,
        updatedAt: nowMs,
        source: isOfflineMode ? "OFFLINE_SMS" : "ONLINE_PWA",
        lat,
        lon,
        gpsAccuracyM: gpsAccuracy ?? undefined,
        peakImpactG10: 120,
        deltaVKmh: 54,
        tiltDeg: 72,
        classifierConfidence: 255,
        triage,
        rawSms: livePacket.rawSms,
        crcHex: livePacket.crcHex,
        rahVeerOptIn,
        reporterHashHex: shaDigest.slice(0, 16),
        status: "NEW",
      };

      if (isOfflineMode) {
        queueOfflineIncident({
          id: record.id,
          rawSms: record.rawSms,
          incident: record,
          queuedAt: nowMs,
        });
      } else {
        await upsertIncident(record);
      }

      setSubmittedRecord(record);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to save triage report.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetReport = () => {
    setSubmittedRecord(null);
    setSubmitError(null);
    setPacketTsSec(Math.floor(Date.now() / 1000));
    setIncidentNumericId(Math.floor(10000000 + Math.random() * 89999999));
  };

  const firstAidItems = useMemo(() => {
    const list: Array<{ title: string; detail: string; critical?: boolean }> = [];
    if (triage.airwayCompromise) {
      list.push({ ...strings.firstAid.airway, critical: true });
    }
    if (triage.bleeding >= 2) {
      list.push({ ...strings.firstAid.pressure, critical: true });
    }
    if (triage.headInjury >= 1 || triage.avpu >= 2) {
      list.push({ ...strings.firstAid.spine, critical: true });
    }
    list.push(strings.firstAid.general);
    return list;
  }, [strings.firstAid, triage]);

  const isCritical = liveProfile.key === "HEAD_NEURO";

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-[#FAFAFA]">
      <TopNav variant="dark" hideThemeToggle />

      <main className="mx-auto max-w-[1440px] px-4 py-5">
        {/* Workstation Header */}
        <div className="mb-4 flex flex-col gap-3 border-b border-[#27272A] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[#FAFAFA]">
              {strings.appTitle}
            </h1>
            <p className="mt-0.5 text-xs text-[#71717A]">{strings.subtitle}</p>
          </div>

          <LanguagePicker
            value={lang}
            onChange={(code) => {
              setLang(code);
              try {
                window.localStorage.setItem("prana_tpl_lang", code);
              } catch {
                // ignore storage errors
              }
            }}
          />
        </div>

        {/* 2-Column Split Workstation (66% / 34%) filling viewport cleanly */}
        <div className="grid grid-cols-1 gap-4 lg:min-h-[calc(100dvh-168px)] lg:grid-cols-[minmax(0,1.95fr)_minmax(350px,1fr)] lg:items-stretch">
          {/* Left Column: Triage Matrix or Submitted Brief */}
          <div className="flex min-w-0 flex-col gap-4">
            {!submittedRecord ? (
              <>
                <TriageTileGrid triage={triage} strings={strings} onChange={setTriage} />

                {isOfflineMode && (
                  <OfflineSmsDrawer
                    rawSms={livePacket.rawSms}
                    crcHex={livePacket.crcHex}
                    bitmaskHex={livePacket.bitmaskHex}
                    strings={strings}
                  />
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-[#27272A] bg-[#111113] p-4">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                      strokeWidth={1.75}
                    />
                    <div>
                      <h2 className="text-sm font-semibold text-[#FAFAFA]">
                        {submittedRecord.source === "OFFLINE_SMS"
                          ? "Offline SMS Packet Ready & Queued Locally"
                          : "Live Dispatch Alert Transmitted"}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">
                        Incident{" "}
                        <span className="font-mono-data tabular-nums text-[#FAFAFA]">
                          {submittedRecord.id}
                        </span>{" "}
                        recorded at{" "}
                        <span className="font-mono-data tabular-nums">
                          {new Date(submittedRecord.createdAt).toLocaleTimeString()}
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                </div>

                {submittedRecord.source === "OFFLINE_SMS" && (
                  <OfflineSmsDrawer
                    rawSms={submittedRecord.rawSms}
                    crcHex={submittedRecord.crcHex}
                    bitmaskHex={livePacket.bitmaskHex}
                    strings={strings}
                  />
                )}

                <HandoffQrCard
                  rawSms={submittedRecord.rawSms}
                  incidentId={submittedRecord.id}
                />

                <section className="rounded-lg border border-[#27272A] bg-[#111113] p-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                    {strings.firstAidTitle}
                  </h3>
                  <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {firstAidItems.map((item, idx) => (
                      <li
                        key={idx}
                        className={`rounded-md border p-3 ${
                          item.critical
                            ? "border-[#EF4444]/40 bg-[#18181B]"
                            : "border-[#27272A] bg-[#09090B]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FAFAFA]">
                          {item.critical && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                          )}
                          {item.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">
                          {item.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                {submittedRecord.rahVeerOptIn && (
                  <RahVeerReceipt
                    incidentId={submittedRecord.id}
                    timestampMs={submittedRecord.createdAt}
                    reporterHashHex={submittedRecord.reporterHashHex}
                    strings={strings}
                  />
                )}
              </div>
            )}
          </div>

          {/* Right Column (35%, Sticky): Live Telemetry & Dispatch Rail */}
          <aside className="rounded-lg border border-[#27272A] bg-[#111113] lg:sticky lg:top-16">
            <div className="divide-y divide-[#27272A]">
              {/* Severity Classification */}
              <div className="p-3.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                    Clinical Classification
                  </span>
                  <span className="font-mono-data text-[10px] text-[#52525B]">
                    {liveAmbulance.type === "TYPE_D_ALS" ? "TYPE D ALS" : "TYPE C BLS"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isCritical ? "bg-[#EF4444]" : liveProfile.key === "HEMORRHAGE" ? "bg-[#D97706]" : "bg-[#10B981]"
                    }`}
                  />
                  <span
                    className={`text-sm font-semibold ${
                      isCritical ? "text-[#EF4444]" : "text-[#FAFAFA]"
                    }`}
                  >
                    {liveProfile.label}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 font-mono-data text-[10px] text-[#A1A1AA]">
                  <Ambulance className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
                  <span>{liveProfile.requiredCapabilities.join(" + ")}</span>
                </div>
              </div>

              {/* Connectivity / Offline SMS Toggle */}
              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="flex items-center gap-2.5">
                  {isOfflineMode ? (
                    <WifiOff className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
                  ) : (
                    <Radio className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
                  )}
                  <div>
                    <div className="font-mono-data text-[11px] font-semibold tracking-[0.04em] text-[#FAFAFA]">
                      {isOfflineMode ? strings.offlineLabel : strings.onlineLabel}
                    </div>
                    <div className="text-[11px] text-[#71717A]">
                      {strings.offlineToggleLabel}
                    </div>
                  </div>
                </div>
                <TactileSwitch
                  checked={simulateOffline}
                  onCheckedChange={setSimulateOffline}
                  ariaLabel={strings.offlineToggleLabel}
                  accent="amber"
                />
              </div>

              {/* GPS Position */}
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#71717A]" strokeWidth={1.75} />
                    <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                      {strings.locationLabel}
                    </span>
                    <span className="rounded border border-[#27272A] bg-[#18181B] px-1 py-0.5 font-mono-data text-[9px] text-[#A1A1AA]">
                      {gpsSource === "DEVICE_GPS" ? "GPS" : "PIN"}
                    </span>
                  </div>
                  <div className="font-mono-data text-[11px] tabular-nums text-[#FAFAFA]">
                    {lat.toFixed(5)}, {lon.toFixed(5)}
                  </div>
                </div>
                {gpsAccuracy !== null && (
                  <div className="mt-0.5 text-right font-mono-data text-[10px] tabular-nums text-[#52525B]">
                    accuracy ±{gpsAccuracy}m
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={requestGps}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-[11px] font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
                  >
                    <Crosshair className="h-3 w-3" strokeWidth={1.75} />
                    {strings.refreshGps}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLat(NH16_DEFAULT_CRASH_PIN.lat);
                      setLon(NH16_DEFAULT_CRASH_PIN.lon);
                      setGpsAccuracy(8);
                      setGpsSource("NH16_PIN");
                      setGpsError(null);
                    }}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-[#FAFAFA]"
                  >
                    <MapPin className="h-3 w-3" strokeWidth={1.75} />
                    NH-16 Pin
                  </button>
                </div>
                {gpsError && (
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#D97706]">
                    <AlertCircle className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    {gpsError}
                  </p>
                )}
              </div>

              {/* Rah-Veer Opt-in */}
              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#FAFAFA]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
                    {strings.rahVeerOptIn}
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-snug text-[#71717A]">
                    {strings.rahVeerDesc}
                  </p>
                </div>
                <TactileSwitch
                  checked={rahVeerOptIn}
                  onCheckedChange={setRahVeerOptIn}
                  ariaLabel={strings.rahVeerOptIn}
                  accent="emerald"
                />
              </div>

              {/* Live Packet Preview & Docked CTA */}
              <div className="p-3.5">
                <div className="mb-1.5 flex items-center justify-between font-mono-data text-[10px] tabular-nums text-[#71717A]">
                  <span>ID {livePacket.incidentId}</span>
                  <span>
                    {livePacket.rawSms.length} chars · CRC {livePacket.crcHex}
                  </span>
                </div>
                <div className="mb-3 truncate rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 font-mono-data text-[10px] text-[#A1A1AA]">
                  {livePacket.rawSms}
                </div>

                {submitError && (
                  <div className="mb-2.5 rounded-md border border-[#EF4444]/40 bg-[#18181B] px-2.5 py-1.5 text-[11px] text-[#EF4444]">
                    {submitError}
                  </div>
                )}

                {!submittedRecord ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className={`flex h-11 w-full items-center justify-center rounded-md px-4 text-xs font-semibold tracking-[-0.01em] transition-colors disabled:opacity-60 ${
                      isOfflineMode
                        ? "bg-[#D97706] text-[#09090B] hover:bg-[#F59E0B]"
                        : "bg-[#EF4444] text-[#FAFAFA] hover:bg-[#DC2626]"
                    }`}
                  >
                    {submitting
                      ? "Transmitting..."
                      : isOfflineMode
                      ? strings.generateSms
                      : strings.submitOnline}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resetReport}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-[#27272A] bg-[#18181B] px-4 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {strings.newReport}
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
