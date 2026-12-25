import { describe, expect, it } from "vitest";
import { mergeAllHospitals } from "@/lib/data/nh16Hospitals";
import {
  calculateSurvivalRouting,
  findNearestAmbulanceBase,
} from "@/lib/routing/survivalEngine";
import type { TriagePayload } from "@/lib/types/domain";

const PROFILES: Record<"HEAD_NEURO" | "HEMORRHAGE" | "MODERATE", TriagePayload> = {
  HEAD_NEURO: {
    avpu: 3,
    airwayCompromise: true,
    bleeding: 1,
    headInjury: 2,
    helmetWorn: false,
    victimCount: 1,
    vehicleClass: 1,
    unconscious: true,
    entrapped: false,
  },
  HEMORRHAGE: {
    avpu: 1,
    airwayCompromise: false,
    bleeding: 3,
    headInjury: 0,
    helmetWorn: true,
    victimCount: 1,
    vehicleClass: 3,
    unconscious: false,
    entrapped: false,
  },
  MODERATE: {
    avpu: 0,
    airwayCompromise: false,
    bleeding: 1,
    headInjury: 0,
    helmetWorn: true,
    victimCount: 1,
    vehicleClass: 1,
    unconscious: false,
    entrapped: false,
  },
};

describe("NH-16 Corridor Simulation Benchmark (120 Scenarios)", () => {
  it("evaluates 40 NH-16 corridor points across 3 trauma profiles in Monsoon Rain + Night", () => {
    const hospitals = mergeAllHospitals({}, 1766658000000);
    const points = 40;
    let headReroutes = 0;
    let headSavedTotal = 0;
    let headSavedMin = Infinity;
    let headSavedMax = -Infinity;
    let hemApexAvoided = 0;
    let modApexAvoided = 0;
    let validFiniteCount = 0;

    for (let i = 0; i < points; i++) {
      const t = i / (points - 1);
      // Sample linearly along Khordha -> Bhubaneswar NH-16 corridor
      const lat = 20.155 + t * (20.285 - 20.155);
      const lon = 85.625 + t * (85.825 - 85.625);

      const head = calculateSurvivalRouting(
        lat,
        lon,
        PROFILES.HEAD_NEURO,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      if (head.naiveNearest.hospital.id !== head.optimal.hospital.id) {
        headReroutes++;
        headSavedTotal += head.minutesSaved;
        headSavedMin = Math.min(headSavedMin, head.minutesSaved);
        headSavedMax = Math.max(headSavedMax, head.minutesSaved);
      }

      const hem = calculateSurvivalRouting(
        lat,
        lon,
        PROFILES.HEMORRHAGE,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      if (hem.optimal.hospital.id !== "aiims-bhubaneswar") {
        hemApexAvoided++;
      }

      const mod = calculateSurvivalRouting(
        lat,
        lon,
        PROFILES.MODERATE,
        hospitals,
        { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
      );
      if (mod.optimal.hospital.id !== "aiims-bhubaneswar") {
        modApexAvoided++;
      }

      if (
        Number.isFinite(head.optimal.tDefMin) &&
        Number.isFinite(hem.optimal.tDefMin) &&
        Number.isFinite(mod.optimal.tDefMin)
      ) {
        validFiniteCount++;
      }
    }

    const avgHeadSaved = headReroutes > 0 ? headSavedTotal / headReroutes : 0;

    // Emit reproducible summary for judges running `npm test`
    console.info(
      `[NH-16 Benchmark] 120 scenarios | HEAD_NEURO rerouted: ${headReroutes}/${points} (avg +${avgHeadSaved.toFixed(1)}m, range ${headSavedMin.toFixed(1)}m..+${headSavedMax.toFixed(1)}m) | Apex preserved HEM: ${hemApexAvoided}/${points}, MOD: ${modApexAvoided}/${points}`
    );

    expect(validFiniteCount).toBe(points);
    expect(headReroutes).toBeGreaterThan(0);
    expect(avgHeadSaved).toBeGreaterThan(0);
  });

  it("maintains safe diversion when apex hospital CT goes offline", () => {
    const now = 1766658000000;
    const hospitals = mergeAllHospitals(
      {
        "aiims-bhubaneswar": {
          hospitalId: "aiims-bhubaneswar",
          status: "RED",
          ctOperational: false,
          bloodBankReady: true,
          availableTraumaBeds: 0,
          lastHeartbeatAt: now,
          updatedBy: "benchmark",
        },
      },
      now
    );

    const routed = calculateSurvivalRouting(
      20.172,
      85.689,
      PROFILES.HEAD_NEURO,
      hospitals,
      { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
    );

    expect(routed.optimal.hospital.id).not.toBe("aiims-bhubaneswar");
    expect(routed.optimal.hospital.liveStatus.ctOperational).toBe(true);
  });

  it("adds simulated 108 t_pickup honestly while preserving hospital time-saved delta", () => {
    const hospitals = mergeAllHospitals({}, 1766658000000);
    const clearPickup = findNearestAmbulanceBase(
      20.172,
      85.689,
      "TYPE_D_ALS",
      { weather: "CLEAR", timeOfDay: "DAY" }
    );
    const rainNightPickup = findNearestAmbulanceBase(
      20.172,
      85.689,
      "TYPE_D_ALS",
      { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
    );

    expect(clearPickup.base.simulated).toBe(true);
    expect(clearPickup.tierMatched).toBe(true);
    expect(rainNightPickup.effectivePickupMin).toBeCloseTo(
      clearPickup.effectivePickupMin * 1.35 * 1.15,
      4
    );

    const withoutPickup = calculateSurvivalRouting(
      20.172,
      85.689,
      PROFILES.HEAD_NEURO,
      hospitals,
      { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
    );
    const withPickup = calculateSurvivalRouting(
      20.172,
      85.689,
      PROFILES.HEAD_NEURO,
      hospitals,
      { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" },
      undefined,
      { pickupMin: rainNightPickup.effectivePickupMin }
    );

    expect(withPickup.pickupMin).toBeCloseTo(
      rainNightPickup.effectivePickupMin,
      4
    );
    expect(withPickup.optimal.tDefMin - withoutPickup.optimal.tDefMin).toBeCloseTo(
      rainNightPickup.effectivePickupMin,
      4
    );
    expect(withPickup.minutesSaved).toBeCloseTo(withoutPickup.minutesSaved, 4);
    expect(withPickup.optimal.hospital.id).toBe(withoutPickup.optimal.hospital.id);
    expect(withPickup.optimal.survivalScore).toBeLessThan(
      withoutPickup.optimal.survivalScore
    );
  });
});
