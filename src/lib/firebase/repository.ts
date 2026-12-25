"use client";

import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseClient, isFirebaseConfigured } from "@/lib/firebase/client";
import type { HospitalLiveStatus, IncidentRecord } from "@/lib/types/domain";

const LOCAL_INCIDENTS_KEY = "prana_tpl_incidents_v1";
const LOCAL_HOSPITALS_KEY = "prana_tpl_hospital_status_v1";
const LOCAL_QUEUE_KEY = "prana_tpl_offline_sms_queue_v1";
const CHANNEL_NAME = "prana_tpl_sync_channel";

export type SyncBackendMode = "FIRESTORE_LIVE" | "LOCAL_BROADCAST";

export interface OfflineQueuedIncident {
  id: string;
  rawSms: string;
  incident: IncidentRecord;
  queuedAt: number;
}

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  try {
    return new BroadcastChannel(CHANNEL_NAME);
  } catch {
    return null;
  }
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private browsing restriction
  }
}

function notifyLocalChange(type: "incidents" | "hospitals"): void {
  const ch = getChannel();
  if (ch) {
    ch.postMessage({ type, ts: Date.now() });
    ch.close();
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(`prana-local-${type}`));
  }
}

export function getSyncBackendMode(): SyncBackendMode {
  return isFirebaseConfigured() ? "FIRESTORE_LIVE" : "LOCAL_BROADCAST";
}

export function queueOfflineIncident(item: OfflineQueuedIncident): void {
  const current = readLocalJson<OfflineQueuedIncident[]>(LOCAL_QUEUE_KEY, []);
  const deduped = [item, ...current.filter((x) => x.id !== item.id)];
  writeLocalJson(LOCAL_QUEUE_KEY, deduped);
  notifyLocalChange("incidents");
}

export function getOfflineQueue(): OfflineQueuedIncident[] {
  return readLocalJson<OfflineQueuedIncident[]>(LOCAL_QUEUE_KEY, []);
}

export function removeFromOfflineQueue(id: string): void {
  const current = readLocalJson<OfflineQueuedIncident[]>(LOCAL_QUEUE_KEY, []);
  writeLocalJson(
    LOCAL_QUEUE_KEY,
    current.filter((x) => x.id !== id)
  );
}

export async function flushOfflineQueue(): Promise<number> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return 0;
  let flushed = 0;
  for (const item of queue) {
    try {
      await upsertIncident(item.incident);
      removeFromOfflineQueue(item.id);
      flushed += 1;
    } catch {
      break;
    }
  }
  return flushed;
}

const STATUS_RANK: Record<IncidentRecord["status"], number> = {
  NEW: 0,
  TRIAGED: 1,
  DISPATCHED: 2,
  ARRIVED: 3,
  CLOSED: 4,
};

/**
 * Monotonic merge: prevents stale offline replays from regressing an incident
 * that has already advanced on another device.
 */
function mergeMonotonic(
  existing: IncidentRecord | undefined,
  incoming: IncidentRecord
): IncidentRecord {
  if (!existing) return incoming;
  const existingRank = STATUS_RANK[existing.status] ?? 0;
  const incomingRank = STATUS_RANK[incoming.status] ?? 0;
  if (existingRank > incomingRank) {
    return existing;
  }
  if (existingRank === incomingRank && existing.updatedAt > incoming.updatedAt) {
    return existing;
  }
  return incoming;
}

export async function upsertIncident(incident: IncidentRecord): Promise<void> {
  // Always persist locally with monotonic state reconciliation
  const existing = readLocalJson<IncidentRecord[]>(LOCAL_INCIDENTS_KEY, []);
  const prev = existing.find((x) => x.id === incident.id);
  const reconciled = mergeMonotonic(prev, incident);
  const next = [reconciled, ...existing.filter((x) => x.id !== incident.id)].sort(
    (a, b) => b.createdAt - a.createdAt
  );
  writeLocalJson(LOCAL_INCIDENTS_KEY, next);
  notifyLocalChange("incidents");

  const { db } = getFirebaseClient();
  if (!db) return;

  const ref = doc(db, "incidents", reconciled.id);
  await setDoc(ref, reconciled, { merge: true });
}

export async function patchIncident(
  incidentId: string,
  patch: Partial<IncidentRecord>
): Promise<void> {
  const now = Date.now();
  const payload = { ...patch, updatedAt: now };

  const existing = readLocalJson<IncidentRecord[]>(LOCAL_INCIDENTS_KEY, []);
  const next = existing.map((item) =>
    item.id === incidentId ? { ...item, ...payload } : item
  );
  writeLocalJson(LOCAL_INCIDENTS_KEY, next);
  notifyLocalChange("incidents");

  const { db } = getFirebaseClient();
  if (!db) return;

  const ref = doc(db, "incidents", incidentId);
  await updateDoc(ref, payload);
}

export async function upsertHospitalStatus(status: HospitalLiveStatus): Promise<void> {
  const existing = readLocalJson<Record<string, HospitalLiveStatus>>(
    LOCAL_HOSPITALS_KEY,
    {}
  );
  const next = { ...existing, [status.hospitalId]: status };
  writeLocalJson(LOCAL_HOSPITALS_KEY, next);
  notifyLocalChange("hospitals");

  const { db } = getFirebaseClient();
  if (!db) return;

  const ref = doc(db, "hospital_status", status.hospitalId);
  await setDoc(ref, status, { merge: true });
}

export function subscribeIncidents(
  onData: (incidents: IncidentRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const emitLocal = () => {
    const items = readLocalJson<IncidentRecord[]>(LOCAL_INCIDENTS_KEY, []).sort(
      (a, b) => b.createdAt - a.createdAt
    );
    onData(items);
  };

  const { db } = getFirebaseClient();
  if (!db) {
    emitLocal();
    const ch = getChannel();
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "incidents") emitLocal();
    };
    const onCustom = () => emitLocal();
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_INCIDENTS_KEY) emitLocal();
    };
    ch?.addEventListener("message", onMessage);
    window.addEventListener("prana-local-incidents", onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      ch?.removeEventListener("message", onMessage);
      ch?.close();
      window.removeEventListener("prana-local-incidents", onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }

  emitLocal();
  const q = query(collection(db, "incidents"), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const remote: IncidentRecord[] = [];
      snapshot.forEach((d) => {
        remote.push(d.data() as IncidentRecord);
      });
      writeLocalJson(LOCAL_INCIDENTS_KEY, remote);
      onData(remote);
    },
    (err) => {
      onError?.(err);
      emitLocal();
    }
  );
}

export function subscribeHospitalStatuses(
  onData: (map: Record<string, HospitalLiveStatus>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const emitLocal = () => {
    const map = readLocalJson<Record<string, HospitalLiveStatus>>(
      LOCAL_HOSPITALS_KEY,
      {}
    );
    onData(map);
  };

  const { db } = getFirebaseClient();
  if (!db) {
    emitLocal();
    const ch = getChannel();
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "hospitals") emitLocal();
    };
    const onCustom = () => emitLocal();
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_HOSPITALS_KEY) emitLocal();
    };
    ch?.addEventListener("message", onMessage);
    window.addEventListener("prana-local-hospitals", onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      ch?.removeEventListener("message", onMessage);
      ch?.close();
      window.removeEventListener("prana-local-hospitals", onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }

  emitLocal();
  const col = collection(db, "hospital_status");
  return onSnapshot(
    col,
    (snapshot) => {
      const map: Record<string, HospitalLiveStatus> = {};
      snapshot.forEach((d) => {
        const data = d.data() as HospitalLiveStatus;
        map[data.hospitalId || d.id] = data;
      });
      writeLocalJson(LOCAL_HOSPITALS_KEY, map);
      onData(map);
    },
    (err) => {
      onError?.(err);
      emitLocal();
    }
  );
}
