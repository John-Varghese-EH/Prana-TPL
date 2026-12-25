import { NextRequest, NextResponse } from "next/server";
import {
  buildFallbackPolyline,
  estimateBaseDriveMinutes,
  estimateRoadDistanceKm,
} from "@/lib/routing/haversine";
import type { OsrmRouteResult } from "@/lib/types/domain";

const OSRM_CACHE = new Map<string, { data: OsrmRouteResult; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const UPSTREAM_TIMEOUT_MS = 3000;

function parseCoord(val: string | null, min: number, max: number): number | null {
  if (!val) return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function setBoundedCache(key: string, data: OsrmRouteResult, ttlMs: number): void {
  if (OSRM_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = OSRM_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      OSRM_CACHE.delete(oldestKey);
    }
  }
  OSRM_CACHE.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function resolveOsrmBaseUrl(): string {
  const candidate = process.env.OSRM_BASE_URL || "https://router.project-osrm.org";
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Fall back to canonical public HTTPS host
  }
  return "https://router.project-osrm.org";
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const fromLat = parseCoord(searchParams.get("fromLat"), -90, 90);
  const fromLon = parseCoord(searchParams.get("fromLon"), -180, 180);
  const toLat = parseCoord(searchParams.get("toLat"), -90, 90);
  const toLon = parseCoord(searchParams.get("toLon"), -180, 180);

  if (fromLat === null || fromLon === null || toLat === null || toLon === null) {
    return NextResponse.json(
      { error: "Invalid coordinates. Required: fromLat, fromLon, toLat, toLon." },
      { status: 400 }
    );
  }

  const cacheKey = `${fromLat.toFixed(4)},${fromLon.toFixed(4)}->${toLat.toFixed(4)},${toLon.toFixed(4)}`;
  const cached = OSRM_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    const isLive = cached.data.source === "OSRM_LIVE";
    const routingSource = isLive ? "OSRM_LIVE" : "FALLBACK_BEZIER";
    return NextResponse.json(
      { ...cached.data, routingSource },
      {
        headers: {
          "X-Route-Cache": "HIT",
          "Cache-Control": isLive
            ? "public, max-age=300, stale-while-revalidate=600"
            : "no-store",
        },
      }
    );
  }

  const baseUrl = resolveOsrmBaseUrl();
  const url = `${baseUrl}/route/v1/driving/${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        code?: string;
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };
      const route = json.routes?.[0];
      if (json.code === "Ok" && route && route.geometry?.coordinates?.length) {
        const result: OsrmRouteResult = {
          distanceKm: route.distance / 1000,
          durationMin: route.duration / 60,
          geometry: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
          source: "OSRM_LIVE",
        };
        setBoundedCache(cacheKey, result, CACHE_TTL_MS);
        return NextResponse.json(
          { ...result, routingSource: "OSRM_LIVE" },
          {
            headers: {
              "X-Route-Cache": "MISS",
              "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
            },
          }
        );
      }
    }
  } catch {
    // Fall through to deterministic Bezier fallback
  }

  const fallbackDistanceKm = estimateRoadDistanceKm(fromLat, fromLon, toLat, toLon);
  const fallback: OsrmRouteResult = {
    distanceKm: fallbackDistanceKm,
    durationMin: estimateBaseDriveMinutes(fallbackDistanceKm),
    geometry: buildFallbackPolyline(fromLat, fromLon, toLat, toLon, 15),
    source: "HAVERSINE_FALLBACK",
  };

  setBoundedCache(cacheKey, fallback, 60_000);
  return NextResponse.json(
    { ...fallback, routingSource: "FALLBACK_BEZIER" },
    { headers: { "X-Route-Cache": "FALLBACK" } }
  );
}
