import { SIMULATED_AMBULANCE_BASES } from "@/lib/data/nh16Hospitals";
import {
  estimateBaseDriveMinutes,
  estimateRoadDistanceKm,
} from "@/lib/routing/haversine";
import type {
  AmbulanceBase,
  AmbulanceType,
  EvaluatedHospital,
  MergedHospital,
  PickupLegResult,
  RoutingEnvironment,
  SurvivalRoutingResult,
  TraumaProfileKey,
  TriagePayload,
} from "@/lib/types/domain";

export interface LogisticProfileConfig {
  key: TraumaProfileKey;
  label: string;
  k: number;
  tau: number;
  beta: number;
  tplRequired: number;
  transferPenaltyMin: number;
  requiredCapabilities: string[];
}

export const LOGISTIC_PROFILES: Record<TraumaProfileKey, LogisticProfileConfig> = {
  HEAD_NEURO: {
    key: "HEAD_NEURO",
    label: "Severe Head / Neuro Trauma",
    k: 0.065,
    tau: 60,
    beta: 0.15,
    tplRequired: 0.95,
    transferPenaltyMin: 75,
    requiredCapabilities: ["24x7 CT", "Neurosurgery"],
  },
  HEMORRHAGE: {
    key: "HEMORRHAGE",
    label: "Active / Massive Hemorrhage",
    k: 0.08,
    tau: 45,
    beta: 0.20,
    tplRequired: 0.60,
    transferPenaltyMin: 60,
    requiredCapabilities: ["Blood Bank"],
  },
  MODERATE: {
    key: "MODERATE",
    label: "Moderate Trauma / Limb Fracture",
    k: 0.03,
    tau: 90,
    beta: 0.50,
    tplRequired: 0.54,
    transferPenaltyMin: 0,
    requiredCapabilities: ["Basic Stabilization"],
  },
};

export const LEVEL1_OVERTRIAGE_TPL_THRESHOLD = 0.85;
export const LEVEL1_OVERTRIAGE_GAMMA = 0.85;
export const AIS125_EXCLUDED_NOTE =
  "TYPE_B_PTV (Patient Transport Vehicle) excluded from acute trauma dispatch";

export function classifyTraumaProfile(triage: TriagePayload): LogisticProfileConfig {
  const isSevereHeadOrNeuro =
    triage.headInjury === 2 ||
    triage.avpu === 2 ||
    triage.avpu === 3 ||
    triage.unconscious ||
    triage.airwayCompromise;

  if (isSevereHeadOrNeuro) {
    return LOGISTIC_PROFILES.HEAD_NEURO;
  }

  if (triage.bleeding === 2 || triage.bleeding === 3) {
    return LOGISTIC_PROFILES.HEMORRHAGE;
  }

  return LOGISTIC_PROFILES.MODERATE;
}

export function determineAis125Ambulance(triage: TriagePayload): {
  type: AmbulanceType;
  label: string;
  reason: string;
} {
  const reasons: string[] = [];
  if (triage.avpu === 2 || triage.avpu === 3 || triage.unconscious) {
    reasons.push("Reduced consciousness (AVPU Pain/Unresponsive)");
  }
  if (triage.airwayCompromise) {
    reasons.push("Airway compromise");
  }
  if (triage.headInjury === 2) {
    reasons.push("Severe head/spine trauma");
  }
  if (triage.bleeding === 3) {
    reasons.push("Massive hemorrhage");
  }
  if (triage.entrapped) {
    reasons.push("Victim entrapment");
  }

  if (reasons.length > 0) {
    return {
      type: "TYPE_D_ALS",
      label: "Type D (ALS - Advanced Life Support)",
      reason: reasons.join("; "),
    };
  }

  return {
    type: "TYPE_C_BLS",
    label: "Type C (BLS - Basic Life Support)",
    reason: "No ALS-triggering airway, neuro, massive bleed, or entrapment flags",
  };
}

export function getEnvironmentMultipliers(env: RoutingEnvironment): {
  alphaWeather: number;
  alphaNight: number;
} {
  return {
    alphaWeather: env.weather === "MONSOON_RAIN" ? 1.35 : 1.0,
    alphaNight: env.timeOfDay === "NIGHT" ? 1.15 : 1.0,
  };
}

export interface DriveOverride {
  distanceKm: number;
  baseDriveMin: number;
  source: "OSRM_LIVE" | "HAVERSINE_FALLBACK";
}

export interface SurvivalRoutingOptions {
  /** Optional simulated or live 108 ambulance-to-scene travel time (minutes). */
  pickupMin?: number;
}

export function findNearestAmbulanceBase(
  crashLat: number,
  crashLon: number,
  requiredType: AmbulanceType,
  environment: RoutingEnvironment,
  bases: AmbulanceBase[] = SIMULATED_AMBULANCE_BASES
): PickupLegResult {
  if (bases.length === 0) {
    throw new Error("No ambulance staging bases configured");
  }

  const multipliers = getEnvironmentMultipliers(environment);
  const candidates = bases.map((base) => {
    const distanceKm = estimateRoadDistanceKm(
      base.lat,
      base.lon,
      crashLat,
      crashLon
    );
    const baseDriveMin = estimateBaseDriveMinutes(distanceKm);
    const effectivePickupMin =
      baseDriveMin * multipliers.alphaWeather * multipliers.alphaNight;
    return {
      base,
      distanceKm,
      baseDriveMin,
      effectivePickupMin,
      tierMatched: base.ambulanceType === requiredType,
    };
  });

  const matching = candidates
    .filter((c) => c.tierMatched)
    .sort((a, b) => a.effectivePickupMin - b.effectivePickupMin);
  if (matching.length > 0) {
    return matching[0]!;
  }

  return candidates.sort((a, b) => a.effectivePickupMin - b.effectivePickupMin)[0]!;
}

export function computeSurvivalScore(
  tDefMin: number,
  tplScore: number,
  profile: LogisticProfileConfig,
  gammaOvertriage: number = 1.0
): number {
  const effectiveTplRatio = Math.min(1, tplScore / profile.tplRequired);
  const timeFactor = 1 / (1 + Math.exp(profile.k * (tDefMin - profile.tau)));
  return timeFactor * (profile.beta + (1 - profile.beta) * effectiveTplRatio) * gammaOvertriage;
}

export function calculateSurvivalRouting(
  crashLat: number,
  crashLon: number,
  triage: TriagePayload,
  hospitals: MergedHospital[],
  environment: RoutingEnvironment,
  driveOverrides?: Record<string, DriveOverride>,
  options?: SurvivalRoutingOptions
): SurvivalRoutingResult {
  const profile = classifyTraumaProfile(triage);
  const multipliers = getEnvironmentMultipliers(environment);
  const ambulance = determineAis125Ambulance(triage);
  const rawPickup = options?.pickupMin ?? 0;
  const pickupMin =
    Number.isFinite(rawPickup) && rawPickup > 0 ? rawPickup : 0;

  const evaluated: EvaluatedHospital[] = hospitals.map((hospital) => {
    const override = driveOverrides?.[hospital.id];
    const distanceKm =
      override?.distanceKm ??
      estimateRoadDistanceKm(crashLat, crashLon, hospital.lat, hospital.lon);
    const baseDriveMin =
      override?.baseDriveMin ?? estimateBaseDriveMinutes(distanceKm);
    const routeSource = override?.source ?? "HAVERSINE_FALLBACK";

    const effectiveDriveMin =
      baseDriveMin * multipliers.alphaWeather * multipliers.alphaNight;

    const queueBaseMin = hospital.baseQueueMin;
    const statusPenaltyMin =
      hospital.liveStatus.status === "RED"
        ? 45
        : hospital.liveStatus.status === "AMBER"
        ? 15
        : 0;
    const pmRahatAdminPenaltyMin = hospital.pmRahatEmpaneled ? 0 : 15;
    const totalQueueMin = queueBaseMin + statusPenaltyMin + pmRahatAdminPenaltyMin;

    let transferPenaltyMin = 0;
    let capabilityMatch = true;
    let mismatchReason: string | null = null;

    if (profile.key === "HEAD_NEURO") {
      const hasCt = hospital.liveStatus.ctOperational;
      const hasNeuro = hospital.hasNeurosurgery;
      if (!hasCt || !hasNeuro) {
        transferPenaltyMin = profile.transferPenaltyMin;
        capabilityMatch = false;
        const missing: string[] = [];
        if (!hasCt) missing.push("24x7 CT");
        if (!hasNeuro) missing.push("Neurosurgery");
        mismatchReason = `Missing ${missing.join(" & ")}`;
      }
    } else if (profile.key === "HEMORRHAGE") {
      if (!hospital.liveStatus.bloodBankReady) {
        transferPenaltyMin = profile.transferPenaltyMin;
        capabilityMatch = false;
        mismatchReason = "Missing operational Blood Bank";
      }
    }

    const effectiveTplRatio = Math.min(1, hospital.tplScore / profile.tplRequired);
    const gammaOvertriage =
      profile.key === "MODERATE" &&
      hospital.tplScore >= LEVEL1_OVERTRIAGE_TPL_THRESHOLD
        ? LEVEL1_OVERTRIAGE_GAMMA
        : 1.0;

    const isHeartbeatStale = Boolean(hospital.isHeartbeatStale ?? hospital.isStale);
    const tDefMin =
      pickupMin + effectiveDriveMin + totalQueueMin + transferPenaltyMin;
    const baseScore = computeSurvivalScore(
      tDefMin,
      hospital.tplScore,
      profile,
      gammaOvertriage
    );
    // Dampen confidence slightly when heartbeat is stale (>30 min) without dropping facility.
    const survivalScore = isHeartbeatStale ? baseScore * 0.96 : baseScore;

    return {
      hospital,
      distanceKm,
      baseDriveMin,
      effectiveDriveMin,
      queueBaseMin,
      statusPenaltyMin,
      pmRahatAdminPenaltyMin,
      totalQueueMin,
      transferPenaltyMin,
      tDefMin,
      survivalScore,
      effectiveTplRatio,
      gammaOvertriage,
      isHeartbeatStale,
      capabilityMatch,
      mismatchReason,
      routeSource,
    };
  });

  if (evaluated.length === 0) {
    throw new Error("No hospitals available for survival routing calculation");
  }

  const byDistance = [...evaluated].sort((a, b) => a.distanceKm - b.distanceKm);
  const bySurvival = [...evaluated].sort((a, b) => b.survivalScore - a.survivalScore);

  const naiveNearest = byDistance[0]!;
  const optimal = bySurvival[0]!;
  const minutesSaved = naiveNearest.tDefMin - optimal.tDefMin;
  const survivalGainRatio =
    naiveNearest.survivalScore > 0
      ? optimal.survivalScore / naiveNearest.survivalScore
      : 1;
  const survivalDeltaPts = (optimal.survivalScore - naiveNearest.survivalScore) * 100;
  const dispatchMfrTag =
    optimal.effectiveDriveMin > 20 &&
    environment.weather === "MONSOON_RAIN" &&
    triage.bleeding >= 2;

  return {
    traumaProfile: profile.key,
    traumaProfileLabel: profile.label,
    logisticParams: {
      k: profile.k,
      tau: profile.tau,
      beta: profile.beta,
      tplRequired: profile.tplRequired,
      requiredCapabilities: profile.requiredCapabilities,
    },
    environment,
    multipliers,
    ambulanceType: ambulance.type,
    ambulanceLabel: ambulance.label,
    ambulanceReason: ambulance.reason,
    dispatchMfrTag,
    excludedAmbulanceNote: AIS125_EXCLUDED_NOTE,
    pickupMin,
    rankedHospitals: bySurvival,
    naiveNearest,
    optimal,
    minutesSaved,
    survivalGainRatio,
    survivalDeltaPts,
  };
}
