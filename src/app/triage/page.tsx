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

  const severityTone =
    liveProfile.key === "HEAD_NEURO"
      ? "border-[#DC2626]/25 bg-[#FEF2F2] text-[#B91C1C] dark:border-[#DC2626]/40 dark:bg-[#DC2626]/12 dark:text-[#FCA5A5]"
      : liveProfile.key === "HEMORRHAGE"
      ? "border-[#D97706]/30 bg-[#FFFBEB] text-[#B45309] dark:border-[#D97706]/40 dark:bg-[#D97706]/12 dark:text-[#FCD34D]"
      : "border-[#059669]/25 bg-[#ECFDF5] text-[#047857] dark:border-[#059669]/40 dark:bg-[#059669]/12 dark:text-[#6EE7B7]";

  return (
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B] dark:bg-[#070709] dark:text-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto max-w-2xl px-4 pb-32 pt-5">
        {/* Header & Language Switcher */}
        <div className="prana-enter flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-[#09090B] dark:text-[#FAFAFA]">
              {strings.appTitle}
            </h1>
            <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {strings.subtitle}
            </p>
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

        {/* Live Clinical Classification Readout */}
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${severityTone}`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Ambulance className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{liveProfile.label}</span>
          </div>
          <span className="font-mono-data rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-black/[0.06] dark:bg-black/30 dark:ring-0">
            {liveAmbulance.type === "TYPE_D_ALS" ? "TYPE D ALS" : "TYPE C BLS"} ·{" "}
            {liveProfile.requiredCapabilities.join(" + ")}
          </span>
        </div>

        {/* Connectivity and location controls */}
        <div className="prana-tray-light mt-3 space-y-1.5">
          <div className="prana-card-light flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              {isOfflineMode ? (
                <WifiOff
                  className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]"
                  strokeWidth={1.75}
                />
              ) : (
                <Radio
                  className="h-4 w-4 text-[#047857] dark:text-[#34D399]"
                  strokeWidth={1.75}
                />
              )}
              <div>
                <div className="font-mono-data text-[11px] font-semibold tracking-[0.04em]">
                  {isOfflineMode ? (
                    <span className="text-[#B45309] dark:text-[#FBBF24]">
                      {strings.offlineLabel}
                    </span>
                  ) : (
                    <span className="text-[#047857] dark:text-[#34D399]">
                      {strings.onlineLabel}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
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

          <div className="prana-card-light px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin
                  className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]"
                  strokeWidth={1.75}
                />
                <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
                  {strings.locationLabel}
                </span>
                <span className="rounded-md bg-black/[0.05] px-1.5 py-0.5 font-mono-data text-[10px] text-[#3F3F46] dark:bg-white/[0.08] dark:text-[#D4D4D8]">
                  {gpsSource === "DEVICE_GPS" ? "GPS" : "PIN"}
                </span>
              </div>
              <div className="font-mono-data text-xs text-[#09090B] dark:text-[#FAFAFA]">
                {lat.toFixed(5)}, {lon.toFixed(5)}
                {gpsAccuracy !== null && (
                  <span className="ml-2 text-[#52525B] dark:text-[#A1A1AA]">
                    ±{gpsAccuracy}m
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={requestGps}
                className="prana-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-[#F7F7FA] px-3 text-xs font-medium text-[#09090B] hover:bg-black/[0.05] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#FAFAFA] dark:hover:bg-white/[0.1]"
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
                className="prana-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] px-3 text-xs font-medium text-[#1D4ED8] hover:bg-[#DBEAFE] dark:border-[#2563EB]/40 dark:bg-[#2563EB]/15 dark:text-[#93C5FD] dark:hover:bg-[#2563EB]/25"
              >
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                {strings.pinNh16} (20.1720, 85.6890)
              </button>
            </div>
            {gpsError && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#B45309] dark:text-[#FBBF24]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                {gpsError}
              </p>
            )}
          </div>
        </div>

        {!submittedRecord ? (
          <>
            <div className="mt-4">
              <TriageTileGrid triage={triage} strings={strings} onChange={setTriage} />
            </div>

            {/* Opt-in Rah-Veer Toggle */}
            <div className="prana-card-light mt-4 flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                  <ShieldCheck
                    className="h-4 w-4 text-[#047857] dark:text-[#34D399]"
                    strokeWidth={1.75}
                  />
                  {strings.rahVeerOptIn}
                </div>
                <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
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

            {isOfflineMode && (
              <div className="mt-4">
                <OfflineSmsDrawer
                  rawSms={livePacket.rawSms}
                  crcHex={livePacket.crcHex}
                  bitmaskHex={livePacket.bitmaskHex}
                  strings={strings}
                />
              </div>
            )}

            {submitError && (
              <div className="mt-3 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C] dark:border-[#DC2626]/40 dark:bg-[#DC2626]/15 dark:text-[#FCA5A5]">
                {submitError}
              </div>
            )}
          </>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="prana-card-light border-[#059669]/30 p-4 dark:border-[#059669]/40">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#047857] dark:text-[#34D399]"
                  strokeWidth={1.75}
                />
                <div>
                  <h2 className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                    {submittedRecord.source === "OFFLINE_SMS"
                      ? "Offline SMS Packet Ready & Queued Locally"
                      : "Live Dispatch Alert Transmitted"}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    Incident{" "}
                    <span className="font-mono-data text-[#09090B] dark:text-[#FAFAFA]">
                      {submittedRecord.id}
                    </span>{" "}
                    recorded at {new Date(submittedRecord.createdAt).toLocaleTimeString()}.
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

            {/* First-Aid Action Card */}
            <section className="prana-card-light p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
                {strings.firstAidTitle}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {firstAidItems.map((item, idx) => (
                  <li
                    key={idx}
                    className={`rounded-xl border p-3 ${
                      item.critical
                        ? "border-[#DC2626]/25 bg-[#FEF2F2] dark:border-[#DC2626]/35 dark:bg-[#DC2626]/10"
                        : "border-black/[0.07] bg-[#F7F7FA] dark:border-white/10 dark:bg-white/[0.03]"
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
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

            <button
              type="button"
              onClick={resetReport}
              className="prana-press inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-black/[0.1] bg-white px-4 text-sm font-semibold text-[#09090B] shadow-sm hover:bg-[#F7F7FA] dark:border-white/15 dark:bg-[#1C1C21] dark:text-[#FAFAFA] dark:hover:bg-[#27272D]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              {strings.newReport}
            </button>
          </div>
        )}
      </main>

      {/* Bottom action bar */}
      {!submittedRecord && (
        <div className="prana-dock-light fixed bottom-0 left-0 right-0 z-30 px-4 pb-4 pt-3">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className={`prana-press flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold tracking-[-0.01em] shadow-lg ${
                isOfflineMode
                  ? "bg-[#D97706] text-[#09090B] hover:bg-[#F59E0B]"
                  : "bg-[#DC2626] text-[#FAFAFA] hover:bg-[#EF4444]"
              } disabled:opacity-60`}
            >
              {isOfflineMode ? strings.generateSms : strings.submitOnline}
            </button>
            <div className="mt-1.5 flex items-center justify-center gap-2 font-mono-data text-[10px] text-[#52525B] dark:text-[#71717A]">
              <span>ID {livePacket.incidentId}</span>
              <span>|</span>
              <span>{livePacket.rawSms.length} chars</span>
              <span>|</span>
              <span>CRC {livePacket.crcHex}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
