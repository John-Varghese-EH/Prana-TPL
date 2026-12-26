"use client";

import { useEffect, useState } from "react";
import { CloudOff, Database, Radio } from "lucide-react";
import { getOfflineQueue, getSyncBackendMode } from "@/lib/firebase/repository";

interface SyncStatusBadgeProps {
  dark?: boolean;
}

export function SyncStatusBadge({ dark = false }: SyncStatusBadgeProps) {
  const [online, setOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);
  const [mode, setMode] = useState<"FIRESTORE_LIVE" | "LOCAL_BROADCAST">("LOCAL_BROADCAST");

  useEffect(() => {
    setOnline(navigator.onLine);
    setMode(getSyncBackendMode());
    setQueueCount(getOfflineQueue().length);

    const onOnline = () => {
      setOnline(true);
      setQueueCount(getOfflineQueue().length);
    };
    const onOffline = () => setOnline(false);
    const onQueueChange = () => setQueueCount(getOfflineQueue().length);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("prana-local-incidents", onQueueChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("prana-local-incidents", onQueueChange);
    };
  }, []);

  const isFirestore = mode === "FIRESTORE_LIVE";

  if (!online) {
    return (
      <div
        title="No internet connection. Packets queue locally for automatic SMS or cloud replay."
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tracking-tight ${
          dark
            ? "border-[#D97706]/40 bg-[#D97706]/15 text-[#FBBF24]"
            : "border-[#D97706]/30 bg-[#FFFBEB] text-[#B45309]"
        }`}
      >
        <span className="h-2 w-2 rounded-full bg-[#D97706]" aria-hidden="true" />
        <CloudOff className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span className="tabular-nums">
          Offline Queue - SMS Ready{queueCount > 0 ? ` (${queueCount})` : ""}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tracking-tight ${
        dark
          ? isFirestore
            ? "border-[#059669]/35 bg-[#059669]/15 text-[#34D399]"
            : "border-white/15 bg-white/[0.06] text-[#D4D4D8]"
          : isFirestore
          ? "border-[#059669]/25 bg-[#ECFDF5] text-[#047857]"
          : "border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]"
      }`}
      title={
        isFirestore
          ? "Firestore asia-south1 (Mumbai)"
          : "Local persistence active. Set NEXT_PUBLIC_FIREBASE_* env vars for cloud sync."
      }
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          isFirestore ? "bg-[#059669]" : "bg-[#71717A]"
        }`}
      />
      {isFirestore ? (
        <Radio className="h-3.5 w-3.5" strokeWidth={1.75} />
      ) : (
        <Database className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      <span className="whitespace-nowrap">
        {isFirestore ? (
          <>
            <span className="sm:hidden">Cloud Live</span>
            <span className="hidden sm:inline">Cloud Live - Mumbai</span>
          </>
        ) : (
          <>
            <span className="sm:hidden">Local</span>
            <span className="hidden sm:inline">Local Mode (Env Unconfigured)</span>
          </>
        )}
      </span>
      {queueCount > 0 && (
        <span className="ml-1 rounded bg-[#D97706]/20 px-1 py-0.5 font-mono-data text-[10px] text-[#D97706]">
          {queueCount}
        </span>
      )}
    </div>
  );
}
