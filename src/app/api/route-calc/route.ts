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

const MAX_BODY_BYTES = 16384;

function isIntInRange(value: unknown, min: number, max: number): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function isValidTriagePayload(value: unknown): value is TriagePayload {
  if (!value || typeof value !== "object") return false;
  const t = value as Record<string, unknown>;
  return (
    isIntInRange(t.avpu, 0, 3) &&
    isIntInRange(t.bleeding, 0, 3) &&
    isIntInRange(t.headInjury, 0, 2) &&
    isIntInRange(t.vehicleClass, 0, 4) &&
    isIntInRange(t.victimCount, 1, 7) &&
    typeof t.airwayCompromise === "boolean" &&
    typeof t.helmetWorn === "boolean" &&
    typeof t.unconscious === "boolean" &&
    typeof t.entrapped === "boolean"
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request body exceeds 16 KB limit." },
        { status: 413 }
      );
    }
    const body = JSON.parse(rawBody) as RouteCalcRequestBody;
    if (
      typeof body.crashLat !== "number" ||
      !Number.isFinite(body.crashLat) ||
      body.crashLat < -90 ||
      body.crashLat > 90 ||
      typeof body.crashLon !== "number" ||
      !Number.isFinite(body.crashLon) ||
      body.crashLon < -180 ||
      body.crashLon > 180 ||
      !isValidTriagePayload(body.triage)
    ) {
      return NextResponse.json(
        { error: "Invalid request bounds. Required: finite crashLat [-90,90], crashLon [-180,180], and valid triage payload." },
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
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Malformed JSON request body." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Route calculation failed." },
      { status: 500 }
    );
  }
}
