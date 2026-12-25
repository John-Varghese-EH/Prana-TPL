"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Ambulance,
  CheckCircle2,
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
    <div className="min-h-[100dvh] overflow-x-hidden bg-[#09090B] text-[#FAFAFA]">
      <TopNav variant="dark" />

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

      <main className="mx-auto max-w-7xl px-4 pb-40 pt-5 md:pb-24 md:pt-6">
        {/* Workstation Header */}
        <div className="mb-5 flex flex-col gap-3 border-b border-slate-300 pb-4 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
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
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                voiceActive
                  ? "border-[#DC2626] bg-[#DC2626]/20 text-[#FCA5A5]"
                  : "border-[#27272A] bg-[#18181B] text-[#FAFAFA] hover:border-[#3F3F46]"
              }`}
            >
              {voiceActive ? (
                <MicOff className="h-4 w-4 text-[#DC2626]" strokeWidth={1.75} />
              ) : (
                <Mic className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
              )}
              <span>{voiceActive ? "Listening..." : "Voice Triage"}</span>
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
            className="mb-4 rounded-xl border border-[#27272A] bg-[#18181B] px-3.5 py-2 text-xs text-[#D4D4D8]"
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
          <aside className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-[#0E0E11] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] lg:sticky lg:top-16">
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
              {/* Severity Classification */}
              <div className="p-5">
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
              <div className="flex items-center justify-between gap-3 p-5">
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
              <div className="p-5">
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
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-slate-100/90 px-3 text-xs font-semibold text-slate-800 transition-all duration-150 hover:bg-slate-200/80 active:scale-[0.985] dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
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
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-slate-100/90 px-3 text-xs font-semibold text-slate-800 transition-all duration-150 hover:bg-slate-200/80 active:scale-[0.985] dark:border-white/[0.08] dark:bg-[#141418] dark:text-zinc-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1B1B21]"
                  >
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    NH-16 Pin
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
              <div className="flex items-center justify-between gap-3 p-5">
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

              {/* Live Packet Preview (single sticky bottom CTA lives below) */}
              <div className="p-5">
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-1.5 flex flex-wrap items-center justify-between gap-1 font-mono-data text-[10.5px] tabular-nums text-[#A1A1AA]"
                >
                  <span>
                    {PRANA_PACKET_BYTES} bytes | CRC-16: {livePacket.crcHex}
                  </span>
                  <span className="text-[#10B981]">
                    {livePacket.rawSms.length} / {GSM7_SINGLE_SEGMENT_LIMIT} chars (GSM-7) -{" "}
                    {Math.max(0, GSM7_SINGLE_SEGMENT_LIMIT - livePacket.rawSms.length)} chars free
                  </span>
                </div>
                <div className="truncate rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 font-mono-data text-[11px] text-[#D4D4D8]">
                  {livePacket.rawSms}
                </div>

                {submitError && (
                  <div className="mt-2.5 rounded-xl border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-400">
                    {submitError}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Single Sticky Bottom Primary Action Bar (all viewports) */}
      <div className="fixed inset-x-0 bottom-16 z-40 border-t border-[#27272A] bg-[#09090B]/95 px-4 py-2.5 backdrop-blur-md md:bottom-0">
        <div className="mx-auto max-w-7xl">
          {!submittedRecord ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className={`flex min-h-[56px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.99] disabled:opacity-60 ${
                isOfflineMode
                  ? "border-amber-300/40 bg-[#D97706] text-[#09090B] hover:bg-[#F59E0B]"
                  : "border-[#DC2626] bg-[#DC2626] text-white hover:bg-[#EF4444]"
              }`}
            >
              {isOfflineMode ? (
                <WifiOff className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Radio className="h-4 w-4" strokeWidth={1.75} />
              )}
              {submitting
                ? "Transmitting..."
                : isOfflineMode
                ? "Open Offline 51-Char SMS"
                : "Transmit Live Dispatch Alert"}
            </button>
          ) : (
            <button
              type="button"
              onClick={resetReport}
              className="flex min-h-[56px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl border border-[#27272A] bg-[#18181B] px-4 text-sm font-semibold text-[#FAFAFA] hover:border-[#3F3F46]"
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
