import { describe, expect, it } from "vitest";
import { mergeAllHospitals, NH16_DEFAULT_CRASH_PIN } from "@/lib/data/nh16Hospitals";
import { buildFallbackPolyline } from "@/lib/routing/haversine";
import { calculateSurvivalRouting } from "@/lib/routing/survivalEngine";
import type { TriagePayload } from "@/lib/types/domain";

describe("NH-16 Survival Optimization & AIS-125 Routing Engine", () => {
  const baseTime = 1766658000000;
  const hospitals = mergeAllHospitals({}, baseTime);

  it("routes Severe Head Trauma from NH-16 Khordha Bypass to Level 1 Neuro/CT center and assigns Type D ALS", () => {
    const headTrauma: TriagePayload = {
      avpu: 3,
      airwayCompromise: true,
      bleeding: 1,
      headInjury: 2,
      helmetWorn: false,
      victimCount: 1,
      vehicleClass: 1,
      unconscious: true,
      entrapped: false,
    };

    const result = calculateSurvivalRouting(
      NH16_DEFAULT_CRASH_PIN.lat,
      NH16_DEFAULT_CRASH_PIN.lon,
      headTrauma,
      hospitals,
      { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
    );

    expect(result.traumaProfile).toBe("HEAD_NEURO");
    expect(result.ambulanceType).toBe("TYPE_D_ALS");
    expect(result.naiveNearest.hospital.id).toBe("chc-jatni");
    expect(result.naiveNearest.transferPenaltyMin).toBe(75);
    expect(result.optimal.hospital.id).toBe("aiims-bhubaneswar");
    expect(result.optimal.capabilityMatch).toBe(true);
    expect(result.minutesSaved).toBeGreaterThan(40);
    expect(result.survivalGainRatio).toBeGreaterThan(2);
  });

  it("applies 60-minute transfer penalty to facilities lacking blood bank for active hemorrhage", () => {
    const hemorrhage: TriagePayload = {
      avpu: 1,
      airwayCompromise: false,
      bleeding: 3,
      headInjury: 0,
      helmetWorn: true,
      victimCount: 2,
      vehicleClass: 3,
      unconscious: false,
      entrapped: false,
    };

    const result = calculateSurvivalRouting(
      NH16_DEFAULT_CRASH_PIN.lat,
      NH16_DEFAULT_CRASH_PIN.lon,
      hemorrhage,
      hospitals,
      { weather: "CLEAR", timeOfDay: "DAY" }
    );

    expect(result.traumaProfile).toBe("HEMORRHAGE");
    expect(result.ambulanceType).toBe("TYPE_D_ALS");
    expect(result.naiveNearest.hospital.id).toBe("chc-jatni");
    expect(result.naiveNearest.transferPenaltyMin).toBe(60);
    expect(result.optimal.hospital.liveStatus.bloodBankReady).toBe(true);
    expect(result.optimal.transferPenaltyMin).toBe(0);
  });

  it("assigns Type C BLS for moderate trauma and balances load without tertiary penalty", () => {
    const moderate: TriagePayload = {
      avpu: 0,
      airwayCompromise: false,
      bleeding: 1,
      headInjury: 0,
      helmetWorn: true,
      victimCount: 1,
      vehicleClass: 1,
      unconscious: false,
      entrapped: false,
    };

    const result = calculateSurvivalRouting(
      NH16_DEFAULT_CRASH_PIN.lat,
      NH16_DEFAULT_CRASH_PIN.lon,
      moderate,
      hospitals,
      { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" }
    );

    expect(result.traumaProfile).toBe("MODERATE");
    expect(result.ambulanceType).toBe("TYPE_C_BLS");
    expect(result.rankedHospitals.every((h) => h.transferPenaltyMin === 0)).toBe(true);
    expect(result.optimal.hospital.pmRahatEmpaneled).toBe(true);
  });

  it("re-routes away from AIIMS Bhubaneswar when its live ER status turns RED or CT fails", () => {
    const liveMap = {
      "aiims-bhubaneswar": {
        hospitalId: "aiims-bhubaneswar",
        status: "RED" as const,
        ctOperational: false,
        bloodBankReady: true,
        availableTraumaBeds: 0,
        lastHeartbeatAt: baseTime,
      },
    };
    const degradedHospitals = mergeAllHospitals(liveMap, baseTime);

    const headTrauma: TriagePayload = {
      avpu: 3,
      airwayCompromise: false,
      bleeding: 1,
      headInjury: 2,
      helmetWorn: false,
      victimCount: 1,
      vehicleClass: 1,
      unconscious: true,
      entrapped: false,
    };

    const result = calculateSurvivalRouting(
      NH16_DEFAULT_CRASH_PIN.lat,
      NH16_DEFAULT_CRASH_PIN.lon,
      headTrauma,
      degradedHospitals,
      { weather: "CLEAR", timeOfDay: "DAY" }
    );

    expect(result.optimal.hospital.id).not.toBe("aiims-bhubaneswar");
    expect(result.optimal.hospital.liveStatus.ctOperational).toBe(true);
    expect(result.optimal.hospital.hasNeurosurgery).toBe(true);
  });

  it("generates a smooth 15-waypoint quadratic Bezier fallback curve preserving exact endpoints", () => {
    const pts = buildFallbackPolyline(20.172, 85.689, 20.2314, 85.7751, 15);
    expect(pts).toHaveLength(15);
    expect(pts[0]?.[0]).toBeCloseTo(20.172, 5);
    expect(pts[0]?.[1]).toBeCloseTo(85.689, 5);
    expect(pts[14]?.[0]).toBeCloseTo(20.2314, 5);
    expect(pts[14]?.[1]).toBeCloseTo(85.7751, 5);
    // Midpoint should curve away from the straight chord
    const straightMidLat = (20.172 + 20.2314) / 2;
    expect(Math.abs((pts[7]?.[0] ?? 0) - straightMidLat)).toBeGreaterThan(0.001);
  });
});
