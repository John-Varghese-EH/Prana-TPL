import type {
  AmbulanceBase,
  HospitalFacility,
  HospitalLiveStatus,
  MergedHospital,
} from "@/lib/types/domain";

export const STALE_HEARTBEAT_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

export const NH16_DEFAULT_CRASH_PIN = {
  label: "NH-16 Khordha Bypass Pin",
  lat: 20.172,
  lon: 85.689,
};

/**
 * Simulated 108 staging posts along NH-16 for demonstration of t_pickup.
 * Production replaces these with live AIS-140 GPS ambulance fleet feeds.
 */
export const SIMULATED_AMBULANCE_BASES: AmbulanceBase[] = [
  {
    id: "108-khordha-bypass",
    label: "108 Khordha Bypass Post (SIM)",
    shortLabel: "Khordha Bypass",
    lat: 20.1782,
    lon: 85.6438,
    ambulanceType: "TYPE_D_ALS",
    simulated: true,
  },
  {
    id: "108-jatni-chc",
    label: "108 Jatni Staging Point (SIM)",
    shortLabel: "Jatni Post",
    lat: 20.1635,
    lon: 85.7082,
    ambulanceType: "TYPE_C_BLS",
    simulated: true,
  },
  {
    id: "108-patrapada",
    label: "108 Patrapada NH-16 Post (SIM)",
    shortLabel: "Patrapada Post",
    lat: 20.2389,
    lon: 85.7586,
    ambulanceType: "TYPE_D_ALS",
    simulated: true,
  },
  {
    id: "108-tangi",
    label: "108 Tangi Highway Post (SIM)",
    shortLabel: "Tangi Post",
    lat: 19.935,
    lon: 85.408,
    ambulanceType: "TYPE_D_ALS",
    simulated: true,
  },
];

export const NH16_HOSPITALS: HospitalFacility[] = [
  {
    id: "aiims-bhubaneswar",
    name: "AIIMS Bhubaneswar",
    shortName: "AIIMS BBSR",
    city: "Bhubaneswar",
    level: "Level 1 Trauma Center",
    ownership: "PUBLIC",
    lat: 20.2314,
    lon: 85.7751,
    tplScore: 0.94,
    pmRahatEmpaneled: true,
    has24x7Ct: true,
    hasNeurosurgery: true,
    hasBloodBank: true,
    baseQueueMin: 8,
    totalTraumaBeds: 32,
    phone: "+91-674-2476789",
  },
  {
    id: "dhh-khordha",
    name: "District Headquarters Hospital, Khordha",
    shortName: "DHH Khordha",
    city: "Khordha",
    level: "Level 2 District",
    ownership: "PUBLIC",
    lat: 20.1865,
    lon: 85.6224,
    tplScore: 0.54,
    pmRahatEmpaneled: true,
    has24x7Ct: false,
    hasNeurosurgery: false,
    hasBloodBank: true,
    baseQueueMin: 10,
    totalTraumaBeds: 18,
    phone: "+91-6755-220034",
  },
  {
    id: "chc-jatni",
    name: "CHC Jatni",
    shortName: "CHC Jatni",
    city: "Jatni",
    level: "Primary/CHC",
    ownership: "PUBLIC",
    lat: 20.1618,
    lon: 85.7069,
    tplScore: 0.22,
    pmRahatEmpaneled: false,
    has24x7Ct: false,
    hasNeurosurgery: false,
    hasBloodBank: false,
    baseQueueMin: 6,
    totalTraumaBeds: 6,
    phone: "+91-674-2490112",
  },
  {
    id: "capital-hospital-bbsr",
    name: "Capital Hospital, Bhubaneswar",
    shortName: "Capital Hosp",
    city: "Bhubaneswar",
    level: "Level 2 District/State",
    ownership: "PUBLIC",
    lat: 20.2587,
    lon: 85.8256,
    tplScore: 0.68,
    pmRahatEmpaneled: true,
    has24x7Ct: true,
    hasNeurosurgery: false,
    hasBloodBank: true,
    baseQueueMin: 14,
    totalTraumaBeds: 24,
    phone: "+91-674-2391983",
  },
  {
    id: "sum-ultimate-bbsr",
    name: "SUM Ultimate Medicare, Bhubaneswar",
    shortName: "SUM Ultimate",
    city: "Bhubaneswar",
    level: "Level 1 Private Tertiary",
    ownership: "PRIVATE",
    lat: 20.2818,
    lon: 85.7681,
    tplScore: 0.88,
    pmRahatEmpaneled: true,
    has24x7Ct: true,
    hasNeurosurgery: true,
    hasBloodBank: true,
    baseQueueMin: 9,
    totalTraumaBeds: 28,
    phone: "+91-674-2386281",
  },
  {
    id: "kims-bbsr",
    name: "KIMS Hospital, Bhubaneswar",
    shortName: "KIMS BBSR",
    city: "Bhubaneswar",
    level: "Level 1 Private Tertiary",
    ownership: "PRIVATE",
    lat: 20.3522,
    lon: 85.8141,
    tplScore: 0.86,
    pmRahatEmpaneled: true,
    has24x7Ct: true,
    hasNeurosurgery: true,
    hasBloodBank: true,
    baseQueueMin: 11,
    totalTraumaBeds: 26,
    phone: "+91-674-7105555",
  },
  {
    id: "apollo-bbsr",
    name: "Apollo Hospitals, Bhubaneswar",
    shortName: "Apollo BBSR",
    city: "Bhubaneswar",
    level: "Level 1 Private Tertiary",
    ownership: "PRIVATE",
    lat: 20.3059,
    lon: 85.8318,
    tplScore: 0.90,
    pmRahatEmpaneled: true,
    has24x7Ct: true,
    hasNeurosurgery: true,
    hasBloodBank: true,
    baseQueueMin: 10,
    totalTraumaBeds: 30,
    phone: "+91-674-6661066",
  },
  {
    id: "scb-cuttack",
    name: "SCB Medical College & Hospital, Cuttack",
    shortName: "SCB Cuttack",
    city: "Cuttack",
    level: "Level 1 Apex Public",
    ownership: "PUBLIC",
    lat: 20.4718,
    lon: 85.8878,
    tplScore: 0.92,
    pmRahatEmpaneled: true,
    has24x7Ct: true,
    hasNeurosurgery: true,
    hasBloodBank: true,
    baseQueueMin: 15,
    totalTraumaBeds: 40,
    phone: "+91-671-2414355",
  },
  {
    id: "chc-tangi",
    name: "CHC Tangi (NH-16)",
    shortName: "CHC Tangi",
    city: "Tangi",
    level: "Primary/CHC",
    ownership: "PUBLIC",
    lat: 19.9219,
    lon: 85.3941,
    tplScore: 0.20,
    pmRahatEmpaneled: false,
    has24x7Ct: false,
    hasNeurosurgery: false,
    hasBloodBank: false,
    baseQueueMin: 5,
    totalTraumaBeds: 4,
    phone: "+91-6756-243210",
  },
];

export function createDefaultHospitalStatus(
  hospital: HospitalFacility,
  nowMs: number = Date.now()
): HospitalLiveStatus {
  return {
    hospitalId: hospital.id,
    status: "GREEN",
    ctOperational: hospital.has24x7Ct,
    bloodBankReady: hospital.hasBloodBank,
    availableTraumaBeds: Math.max(2, Math.floor(hospital.totalTraumaBeds * 0.45)),
    lastHeartbeatAt: nowMs,
    updatedBy: "system-baseline",
  };
}

export function mergeHospitalWithStatus(
  hospital: HospitalFacility,
  liveMap: Record<string, HospitalLiveStatus>,
  nowMs: number = Date.now()
): MergedHospital {
  const liveStatus = liveMap[hospital.id] ?? createDefaultHospitalStatus(hospital, nowMs);
  const isStale = nowMs - liveStatus.lastHeartbeatAt > STALE_HEARTBEAT_THRESHOLD_MS;
  return {
    ...hospital,
    liveStatus,
    isStale,
    isHeartbeatStale: isStale,
  };
}

export function mergeAllHospitals(
  liveMap: Record<string, HospitalLiveStatus> = {},
  nowMs: number = Date.now()
): MergedHospital[] {
  return NH16_HOSPITALS.map((h) => mergeHospitalWithStatus(h, liveMap, nowMs));
}

export function getHospitalById(id: string): HospitalFacility | undefined {
  return NH16_HOSPITALS.find((h) => h.id === id);
}
