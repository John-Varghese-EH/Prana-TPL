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

  if (!online) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tracking-tight ${
          dark
            ? "border-[#D97706]/40 bg-[#D97706]/15 text-[#FBBF24]"
            : "border-[#D97706]/30 bg-[#FFFBEB] text-[#B45309]"
        }`}
      >
        <CloudOff className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span className="tabular-nums">
          Offline{queueCount > 0 ? ` (${queueCount} queued)` : ""}
        </span>
      </div>
    );
  }

  const isFirestore = mode === "FIRESTORE_LIVE";
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tracking-tight ${
        dark
          ? "border-[#059669]/35 bg-[#059669]/15 text-[#34D399]"
          : isFirestore
          ? "border-[#059669]/25 bg-[#ECFDF5] text-[#047857]"
          : "border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]"
      }`}
      title={
        isFirestore
          ? "Synced via Firebase Firestore real-time onSnapshot listeners"
          : "Synced across browser tabs via local persistence + BroadcastChannel (add Firebase env vars for multi-device cloud sync)"
      }
    >
      {isFirestore ? (
        <Radio className="h-3.5 w-3.5" strokeWidth={1.75} />
      ) : (
        <Database className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      <span>{isFirestore ? "Firestore Live" : "Local Sync"}</span>
      {queueCount > 0 && (
        <span className="ml-1 rounded bg-[#D97706]/20 px-1 py-0.5 font-mono-data text-[10px] text-[#D97706]">
          {queueCount}
        </span>
      )}
    </div>
  );
}
