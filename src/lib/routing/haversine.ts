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

export function buildFallbackPolyline(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  segments: number = 10
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    points.push([lat1 + (lat2 - lat1) * t, lon1 + (lon2 - lon1) * t]);
  }
  return points;
}
