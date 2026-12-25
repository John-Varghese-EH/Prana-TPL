"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  MapPin,
  Radio,
  RotateCcw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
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

  useEffect(() => {
    setBrowserOnline(navigator.onLine);
    setPacketTsSec(Math.floor(Date.now() / 1000));
    setIncidentNumericId(Math.floor(10000000 + Math.random() * 89999999));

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
      setGpsError("Geolocation unavailable in this browser. Using NH-16 pin.");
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
        setGpsError("GPS permission denied or signal weak. NH-16 pin retained.");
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

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <TopNav variant="dark" />

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-5">
        {/* Header & Language Switcher */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#FAFAFA]">
              {strings.appTitle}
            </h1>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">{strings.subtitle}</p>
          </div>

          <div
            role="group"
            aria-label="Language selector"
            className="prana-segment-rail-dark inline-flex self-start"
          >
            {(
              [
                { code: "en", label: "English" },
                { code: "hi", label: "हिंदी" },
                { code: "or", label: "ଓଡ଼ିଆ" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`prana-press px-3 py-1.5 text-xs font-medium ${
                  lang === opt.code
                    ? "prana-segment-active-dark"
                    : "rounded-[9px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Connectivity Failover Bar */}
        <div className="prana-card-dark mt-4 flex flex-wrap items-center justify-between gap-3 p-3.5">
          <div className="flex items-center gap-2.5">
            {isOfflineMode ? (
              <WifiOff className="h-4 w-4 text-[#FBBF24]" strokeWidth={1.75} />
            ) : (
              <Radio className="h-4 w-4 text-[#34D399]" strokeWidth={1.75} />
            )}
            <div>
              <div className="font-mono-data text-[11px] font-semibold tracking-[0.04em]">
                {isOfflineMode ? (
                  <span className="text-[#FBBF24]">{strings.offlineLabel}</span>
                ) : (
                  <span className="text-[#34D399]">{strings.onlineLabel}</span>
                )}
              </div>
              <div className="text-[11px] text-[#A1A1AA]">
                {strings.offlineToggleLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={simulateOffline}
            onClick={() => setSimulateOffline((v) => !v)}
            className={`prana-press relative h-7 w-12 rounded-full border p-0.5 transition-colors ${
              simulateOffline
                ? "border-[#D97706] bg-[#D97706]"
                : "border-[#3F3F46] bg-[#27272A]"
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-[#FAFAFA] shadow transition-transform ${
                simulateOffline ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Location Bar */}
        <div className="prana-card-dark mt-3 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
              <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#A1A1AA]">
                {strings.locationLabel}
              </span>
              <span className="rounded bg-[#27272A] px-1.5 py-0.5 font-mono-data text-[10px] text-[#D4D4D8]">
                {gpsSource === "DEVICE_GPS" ? "GPS" : "NH-16 PIN"}
              </span>
            </div>
            <div className="font-mono-data text-xs text-[#FAFAFA]">
              {lat.toFixed(5)}, {lon.toFixed(5)}
              {gpsAccuracy !== null && (
                <span className="ml-2 text-[#A1A1AA]">±{gpsAccuracy}m</span>
              )}
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={requestGps}
              className="prana-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#3F3F46] bg-[#27272A] px-3 text-xs font-medium text-[#FAFAFA] hover:bg-[#3F3F46]"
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
              className="prana-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#2563EB]/40 bg-[#2563EB]/15 px-3 text-xs font-medium text-[#93C5FD] hover:bg-[#2563EB]/25"
            >
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
              {strings.pinNh16} (20.1720, 85.6890)
            </button>
          </div>
          {gpsError && (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#FBBF24]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              {gpsError}
            </p>
          )}
        </div>

        {!submittedRecord ? (
          <>
            <div className="mt-4">
              <TriageTileGrid triage={triage} strings={strings} onChange={setTriage} />
            </div>

            {/* Opt-in Rah-Veer Toggle */}
            <label className="prana-card-dark mt-4 flex cursor-pointer items-start gap-3 p-3.5">
              <input
                type="checkbox"
                checked={rahVeerOptIn}
                onChange={(e) => setRahVeerOptIn(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#3F3F46] bg-[#09090B] accent-[#059669]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#FAFAFA]">
                  <ShieldCheck className="h-4 w-4 text-[#34D399]" strokeWidth={1.75} />
                  {strings.rahVeerOptIn}
                </div>
                <p className="mt-0.5 text-xs text-[#A1A1AA]">{strings.rahVeerDesc}</p>
              </div>
            </label>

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
              <div className="mt-3 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/15 px-3 py-2 text-xs text-[#FCA5A5]">
                {submitError}
              </div>
            )}

            <div className="mt-5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className={`prana-press flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold tracking-[-0.01em] ${
                  isOfflineMode
                    ? "bg-[#D97706] text-[#09090B] hover:bg-[#F59E0B]"
                    : "bg-[#DC2626] text-[#FAFAFA] hover:bg-[#EF4444]"
                } disabled:opacity-60`}
              >
                {isOfflineMode ? strings.generateSms : strings.submitOnline}
              </button>
              <p className="mt-2 text-center font-mono-data text-[11px] text-[#71717A]">
                ID {livePacket.incidentId} | {livePacket.rawSms.length} chars | CRC {livePacket.crcHex}
              </p>
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="prana-card-dark border-[#059669]/40 p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]"
                  strokeWidth={1.75}
                />
                <div>
                  <h2 className="text-sm font-semibold text-[#FAFAFA]">
                    {submittedRecord.source === "OFFLINE_SMS"
                      ? "Offline SMS Packet Ready & Queued Locally"
                      : "Live Dispatch Alert Transmitted"}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">
                    Incident <span className="font-mono-data text-[#FAFAFA]">{submittedRecord.id}</span>{" "}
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

            {/* First-Aid Action Card */}
            <section className="prana-card-dark p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#A1A1AA]">
                {strings.firstAidTitle}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {firstAidItems.map((item, idx) => (
                  <li
                    key={idx}
                    className={`rounded-xl border p-3 ${
                      item.critical
                        ? "border-[#DC2626]/35 bg-[#DC2626]/10"
                        : "border-[#27272A] bg-[#09090B]/70"
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#FAFAFA]">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#D4D4D8]">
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
              className="prana-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#3F3F46] bg-[#18181B] px-4 text-sm font-semibold text-[#FAFAFA] hover:bg-[#27272A]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              {strings.newReport}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
