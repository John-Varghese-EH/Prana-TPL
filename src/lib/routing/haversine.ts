export const EARTH_RADIUS_KM = 6371.0088;
export const ROAD_CURVATURE_FACTOR = 1.28;
export const BASE_AMBULANCE_SPEED_KMH = 45;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function estimateRoadDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  return haversineDistanceKm(lat1, lon1, lat2, lon2) * ROAD_CURVATURE_FACTOR;
}

export function estimateBaseDriveMinutes(
  distanceKm: number,
  speedKmh: number = BASE_AMBULANCE_SPEED_KMH
): number {
  return (distanceKm / speedKmh) * 60;
}

/**
 * Generates a smooth 15-waypoint quadratic Bezier fallback curve when
 * OSRM is unreachable or the client is offline.
 */
export function buildFallbackPolyline(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  waypoints: number = 15
): [number, number][] {
  const count = Math.max(2, waypoints);
  const midLat = (lat1 + lat2) / 2;
  const midLon = (lon1 + lon2) / 2;
  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  const chordLen = Math.hypot(dLat, dLon);

  // Deterministic perpendicular offset mimicking arterial road curvature
  const curvature = 0.14;
  const perpLat = chordLen > 0 ? (-dLon / chordLen) * chordLen * curvature : 0;
  const perpLon = chordLen > 0 ? (dLat / chordLen) * chordLen * curvature : 0;

  const ctrlLat = midLat + perpLat;
  const ctrlLon = midLon + perpLon;

  const points: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const inv = 1 - t;
    const lat = inv * inv * lat1 + 2 * inv * t * ctrlLat + t * t * lat2;
    const lon = inv * inv * lon1 + 2 * inv * t * ctrlLon + t * t * lon2;
    points.push([lat, lon]);
  }
  return points;
}
