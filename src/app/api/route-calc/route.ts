import { NextRequest, NextResponse } from "next/server";
import { mergeAllHospitals } from "@/lib/data/nh16Hospitals";
import { calculateSurvivalRouting, type DriveOverride } from "@/lib/routing/survivalEngine";
import type {
  HospitalLiveStatus,
  RoutingEnvironment,
  TriagePayload,
} from "@/lib/types/domain";

interface RouteCalcRequestBody {
  crashLat: number;
  crashLon: number;
  triage: TriagePayload;
  environment?: RoutingEnvironment;
  hospitalStatuses?: Record<string, HospitalLiveStatus>;
  driveOverrides?: Record<string, DriveOverride>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RouteCalcRequestBody;
    if (
      typeof body.crashLat !== "number" ||
      typeof body.crashLon !== "number" ||
      !body.triage
    ) {
      return NextResponse.json(
        { error: "Required fields: crashLat, crashLon, triage." },
        { status: 400 }
      );
    }

    const hospitals = mergeAllHospitals(body.hospitalStatuses ?? {}, Date.now());
    const environment: RoutingEnvironment = body.environment ?? {
      weather: "CLEAR",
      timeOfDay: "DAY",
    };

    const result = calculateSurvivalRouting(
      body.crashLat,
      body.crashLon,
      body.triage,
      hospitals,
      environment,
      body.driveOverrides
    );

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Route calculation failed." },
      { status: 500 }
    );
  }
}
