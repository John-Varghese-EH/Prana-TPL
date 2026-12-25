"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Ambulance,
  CheckCircle2,
  ChevronDown,
  Crosshair,
  MapPin,
  Mic,
  MicOff,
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
  GSM7_SINGLE_SEGMENT_LIMIT,
  PRANA_PACKET_BYTES,
} from "@/lib/codec/smsProtocol";
import {
  createVoiceTriageProvider,
  type VoiceTriageProvider,
} from "@/lib/triage/voiceAdapter";
import { parseClinicalVoiceTranscript } from "@/lib/triage/voiceParser";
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
  const [rahVeerOptIn, setRahVeerOptIn] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const voiceRef = useRef<VoiceTriageProvider | null>(null);

  const [incidentNumericId, setIncidentNumericId] = useState<number>(0x01604821);
  const [packetTsSec, setPacketTsSec] = useState<number>(() =>
    Math.floor(Date.now() / 1000)
  );
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<IncidentRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPacket, setShowPacket] = useState(false);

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
      voiceRef.current?.stop();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const toggleVoiceTriage = useCallback(() => {
    if (voiceActive) {
      voiceRef.current?.stop();
      setVoiceActive(false);
      return;
    }
    if (!voiceRef.current) {
      voiceRef.current = createVoiceTriageProvider();
    }
    const provider = voiceRef.current;
    if (!provider.isSupported()) {
      setVoiceStatus("Voice unavailable on this browser - use tactile tiles");
      return;
    }
    setVoiceActive(true);
    setVoiceStatus(`Listening (${lang.toUpperCase()})...`);
    provider.start(lang, {
      onTranscript: (transcript, isFinal) => {
        const parsed = parseClinicalVoiceTranscript(transcript);
        if (Object.keys(parsed.patch).length > 0) {
          setTriage((prev) => ({ ...prev, ...parsed.patch }));
        }
        setVoiceStatus(
          parsed.matchedLabels.length > 0
            ? `Matched: ${parsed.matchedLabels.join(", ")}`
            : isFinal
            ? `Heard: "${transcript}"`
            : `Listening: "${transcript}"`
        );
      },
      onError: (msg) => {
        setVoiceStatus(msg);
      },
      onEnd: () => {
        setVoiceActive(false);
      },
    });
  }, [lang, voiceActive]);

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
      peakImpactG10: null,
      deltaVKmh: null,
      tiltDeg: null,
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
        peakImpactG10: null,
        deltaVKmh: null,
        tiltDeg: null,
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
    <div className="min-h-[100dvh] overflow-x-hidden bg-slate-50 text-slate-950 dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <TopNav />

      {/* Sticky Compact Mobile Severity Strip */}
      <div className="sticky top-[52px] z-30 flex h-11 items-center justify-between gap-2 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0E0E11]/95 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isCritical
                ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]"
                : liveProfile.key === "HEMORRHAGE"
                ? "bg-amber-500"
                : "bg-emerald-500"
            }`}
          />
          <span
            className={`truncate text-xs font-semibold ${
              isCritical
                ? "text-red-600 dark:text-red-400"
                : "text-slate-950 dark:text-zinc-100"
            }`}
          >
            {liveProfile.label}
          </span>
        </div>
        <span className="shrink-0 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono-data text-[10px] font-semibold text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-zinc-300">
          {liveAmbulance.type === "TYPE_D_ALS" ? "TYPE D ALS" : "TYPE C BLS"}
        </span>
      </div>

      <main className="mx-auto max-w-7xl px-4 pb-36 pt-5 lg:pb-12 lg:pt-6">
        {/* Workstation Header */}
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-white/[0.08] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
              {strings.appTitle}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
              {strings.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleVoiceTriage}
              aria-pressed={voiceActive}
              aria-label="Voice Triage (BHASHINI Pipeline Ready)"
              title="Speak symptoms hands-free (BHASHINI-ready)"
              className={`inline-flex h-10 touch-manipulation items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 active:scale-[0.98] dark:focus-visible:outline-white ${
                voiceActive
                  ? "border-red-500/60 bg-red-50 text-red-700 shadow-[0_0_16px_-4px_rgba(220,38,38,0.3)] dark:border-red-500/50 dark:bg-[#190E10] dark:text-[#F87171]"
                  : "border-slate-300/80 bg-white text-slate-800 shadow-xs hover:bg-slate-100 dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
              }`}
            >
              {voiceActive ? (
                <MicOff aria-hidden="true" className="h-4 w-4 text-red-600 dark:text-[#F87171]" strokeWidth={1.75} />
              ) : (
                <Mic aria-hidden="true" className="h-4 w-4 text-slate-500 dark:text-zinc-400" strokeWidth={1.75} />
              )}
              <span className="hidden sm:inline">{voiceActive ? "Listening..." : "Voice Input"}</span>
              <span className="sm:hidden">{voiceActive ? "Stop" : "Voice"}</span>
            </button>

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
        </div>

        {voiceStatus && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 shadow-xs dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-300"
          >
            {voiceStatus}
          </div>
        )}

        {/* 2-Column Split Workstation */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_400px]">
          {/* Left Column: Line-by-line vertical stack of all 6 modules */}
          <div className="min-w-0 space-y-4">
            {!submittedRecord ? (
              <>
                <TriageTileGrid triage={triage} strings={strings} onChange={setTriage} />

                {isOfflineMode && (
                  <OfflineSmsDrawer
                    rawSms={livePacket.rawSms}
                    crcHex={livePacket.crcHex}
                    bitmaskHex={livePacket.bitmaskHex}
                    incidentId={livePacket.incidentId}
                    strings={strings}
                  />
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-300 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-500"
                      strokeWidth={1.75}
                    />
                    <div>
                      <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                        {submittedRecord.source === "OFFLINE_SMS"
                          ? "Offline SMS Packet Ready & Queued Locally"
                          : "Live Dispatch Alert Transmitted"}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
                        Incident{" "}
                        <span className="font-mono-data font-semibold tabular-nums text-slate-950 dark:text-white">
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
                    incidentId={submittedRecord.id}
                    strings={strings}
                  />
                )}

                <HandoffQrCard
                  rawSms={submittedRecord.rawSms}
                  incidentId={submittedRecord.id}
                />

                <section className="rounded-lg border border-slate-300 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-400">
                    {strings.firstAidTitle}
                  </h3>
                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {firstAidItems.map((item, idx) => (
                      <li
                        key={idx}
                        className={`rounded-md border p-3.5 ${
                          item.critical
                            ? "border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-zinc-900"
                            : "border-slate-300 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-950 dark:text-white">
                          {item.critical && (
                            <span className="h-2 w-2 rounded-full bg-red-600" />
                          )}
                          {item.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                          {item.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                <RahVeerReceipt
                  incidentId={submittedRecord.id}
                  timestampMs={submittedRecord.createdAt}
                  lat={submittedRecord.lat}
                  lon={submittedRecord.lon}
                  reporterHashHex={submittedRecord.reporterHashHex}
                  severityLabel={liveProfile.label}
                  rahVeerOptIn={submittedRecord.rahVeerOptIn}
                  strings={strings}
                />
              </div>
            )}
          </div>

          {/* Right Column: Sticky Live Telemetry & Dispatch Rail */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/[0.07] dark:bg-[#0E0E12] lg:sticky lg:top-16">
            <div className="space-y-5 divide-y divide-slate-200/80 dark:divide-white/[0.06] [&>*:not(:first-child)]:pt-5">
              {/* Severity Classification */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-zinc-400">
                    Clinical Classification
                  </span>
                  <span className="font-mono-data text-[10px] font-medium text-slate-500 dark:text-zinc-500">
                    {liveAmbulance.type === "TYPE_D_ALS" ? "ALS Ambulance" : "BLS Ambulance"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      isCritical
                        ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]"
                        : liveProfile.key === "HEMORRHAGE"
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                  />
                  <span
                    className={`text-sm font-semibold ${
                      isCritical
                        ? "text-red-600 dark:text-red-400"
                        : "text-slate-950 dark:text-zinc-100"
                    }`}
                  >
                    {liveProfile.label}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 font-mono-data text-[11px] text-slate-500 dark:text-zinc-500">
                  <Ambulance className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{liveProfile.requiredCapabilities.join(" + ")}</span>
                </div>
              </div>

              {/* Connectivity / Offline SMS Toggle */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {isOfflineMode ? (
                    <WifiOff className="h-4 w-4 text-amber-500" strokeWidth={1.75} />
                  ) : (
                    <Radio className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
                  )}
                  <div>
                    <div className="font-mono-data text-xs font-semibold tracking-wide text-slate-950 dark:text-zinc-100">
                      {isOfflineMode ? strings.offlineLabel : strings.onlineLabel}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-500">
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
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-500" strokeWidth={1.75} />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-zinc-400">
                      {strings.locationLabel}
                    </span>
                    <span className="rounded-md border border-slate-300/80 bg-slate-100 px-1.5 py-0.5 font-mono-data text-[9px] font-semibold text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-zinc-300">
                      {gpsSource === "DEVICE_GPS" ? "GPS" : "PIN"}
                    </span>
                  </div>
                  <div className="font-mono-data text-xs font-semibold tabular-nums text-slate-950 dark:text-zinc-100">
                    {lat.toFixed(5)}, {lon.toFixed(5)}
                  </div>
                </div>
                {gpsAccuracy !== null && (
                  <div className="mt-0.5 text-right font-mono-data text-[10px] tabular-nums text-slate-500 dark:text-zinc-600">
                    accuracy ±{gpsAccuracy}m
                  </div>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={requestGps}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300/80 bg-slate-100/90 px-3 text-xs font-semibold text-slate-800 transition-all duration-150 hover:bg-slate-200/80 active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
                  >
                    <Crosshair className="h-3.5 w-3.5" strokeWidth={1.75} />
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
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300/80 bg-slate-100/90 px-3 text-xs font-semibold text-slate-800 transition-all duration-150 hover:bg-slate-200/80 active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
                  >
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {strings.pinNh16}
                  </button>
                </div>
                {gpsError && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {gpsError}
                  </p>
                )}
              </div>

              {/* Rah-Veer Opt-in */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-950 dark:text-zinc-100">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
                    {strings.rahVeerOptIn}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-zinc-500">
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

              {/* Collapsible Packet Row & Desktop Primary CTA */}
              <div className="space-y-4">
                <div>
                  <button
                    type="button"
                    aria-expanded={showPacket}
                    onClick={() => setShowPacket((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-left font-mono-data text-[11px] text-slate-600 transition-colors hover:text-slate-900 dark:border-white/[0.07] dark:bg-[#141418] dark:text-zinc-400 dark:hover:text-zinc-200"
                  >
                    <span className="truncate tabular-nums">
                      {PRANA_PACKET_BYTES} bytes · CRC {livePacket.crcHex} ·{" "}
                      {livePacket.rawSms.length}/{GSM7_SINGLE_SEGMENT_LIMIT} chars
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-sans text-[11px] font-medium">
                      {showPacket ? "Hide Code" : "View Code"}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          showPacket ? "rotate-180" : ""
                        }`}
                        strokeWidth={1.75}
                      />
                    </span>
                  </button>

                  {showPacket && (
                    <div className="mt-2 break-all rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono-data text-[10.5px] text-slate-700 dark:border-white/[0.07] dark:bg-[#09090B] dark:text-zinc-300">
                      {livePacket.rawSms}
                    </div>
                  )}
                </div>

                {submitError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-400">
                    {submitError}
                  </div>
                )}

                {/* Desktop Docked CTA inside Right Sticky Rail */}
                <div className="hidden lg:block">
                  {!submittedRecord ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmit}
                      className={`flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold tracking-[-0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 active:scale-[0.98] disabled:opacity-60 ${
                        isOfflineMode
                          ? "border-amber-300/50 bg-gradient-to-b from-amber-400 to-amber-500 text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_6px_20px_-6px_rgba(245,158,11,0.5)] hover:from-amber-300 hover:to-amber-500"
                          : "border-red-400/50 bg-gradient-to-b from-red-500 to-red-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_22px_-6px_rgba(220,38,38,0.55)] hover:from-red-400 hover:to-red-600"
                      }`}
                    >
                      {isOfflineMode ? (
                        <WifiOff className="h-4 w-4" strokeWidth={1.75} />
                      ) : (
                        <Radio className="h-4 w-4" strokeWidth={1.75} />
                      )}
                      {submitting
                        ? "Sending Alert..."
                        : isOfflineMode
                        ? strings.generateSms
                        : strings.submitOnline}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetReport}
                      className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full border border-slate-300 bg-slate-100 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-200 dark:border-white/[0.1] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#222228]"
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                      {strings.newReport}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile-Only Fixed Bottom Primary Action Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md dark:border-[#27272A] dark:bg-[#09090B]/95 md:bottom-0 lg:hidden">
        <div className="mx-auto max-w-7xl">
          {!submittedRecord ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className={`flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold tracking-[-0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 active:scale-[0.98] disabled:opacity-60 ${
                isOfflineMode
                  ? "border-amber-300/50 bg-gradient-to-b from-amber-400 to-amber-500 text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_6px_20px_-6px_rgba(245,158,11,0.5)]"
                  : "border-red-400/50 bg-gradient-to-b from-red-500 to-red-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_22px_-6px_rgba(220,38,38,0.55)]"
              }`}
            >
              {isOfflineMode ? (
                <WifiOff className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Radio className="h-4 w-4" strokeWidth={1.75} />
              )}
              {submitting
                ? "Sending Alert..."
                : isOfflineMode
                ? strings.generateSms
                : strings.submitOnline}
            </button>
          ) : (
            <button
              type="button"
              onClick={resetReport}
              className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full border border-slate-300 bg-slate-100 px-4 text-sm font-semibold text-slate-900 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              {strings.newReport}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
