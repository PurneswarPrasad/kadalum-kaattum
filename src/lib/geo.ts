import type { Place, UserLocation } from "../types";

/** Fort Kochi, used to decide whether a fix should reframe the map. */
export const KOCHI_CENTER: UserLocation = { lat: 9.9658, lng: 76.2421 };

/** Straight-line radius that still counts as "in Kochi" for the first fix. */
export const KOCHI_RADIUS_M = 40_000;

export const CURRENT_POSITION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 12000,
  maximumAge: 10000,
};

export const WATCH_POSITION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
};

export type LocationStatus = "locating" | "active" | "denied" | "unavailable" | "error";

export interface GeoFix extends UserLocation {
  /** Reported horizontal accuracy in meters. */
  accuracy: number;
}

const EARTH_RADIUS_M = 6_371_000;

export function haversineMeters(from: UserLocation, to: UserLocation): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isNearKochi(point: UserLocation): boolean {
  return haversineMeters(point, KOCHI_CENTER) <= KOCHI_RADIUS_M;
}

/** `320 m` under a kilometre, `1.4 km` beyond that. */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "";
  const roundedMeters = meters < 100 ? Math.round(meters) : Math.round(meters / 10) * 10;
  if (roundedMeters < 1000) return `${Math.max(0, roundedMeters)} m`;
  const km = roundedMeters / 1000;
  if (km < 10) {
    const tenth = Math.round(km * 10) / 10;
    if (Number.isInteger(tenth)) return `${tenth.toFixed(0)} km`;
    return `${tenth.toFixed(1)} km`;
  }
  return `${Math.round(km)} km`;
}

export function toGeoFix(position: GeolocationPosition): GeoFix {
  const accuracy = position.coords.accuracy;
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 0,
  };
}

export function locationStatusFromError(error: GeolocationPositionError): LocationStatus {
  if (error.code === error.PERMISSION_DENIED) return "denied";
  if (error.code === error.POSITION_UNAVAILABLE) return "unavailable";
  return "error";
}

export function locationHint(status: LocationStatus): string | null {
  if (status === "denied") return "Location blocked. Tap to retry.";
  if (status === "unavailable") return "Location unavailable. Tap to retry.";
  if (status === "error") return "Couldn't find you. Tap to retry.";
  return null;
}

/**
 * Accuracy ring in meters. A small floor keeps the halo outside the 28px dot
 * at street zoom; larger reported uncertainty is shown as-is, up to 3 km.
 */
export function accuracyRadius(meters: number): number {
  const reported = Number.isFinite(meters) && meters > 0 ? meters : 0;
  return Math.min(3000, Math.max(reported, 100));
}

export interface NearestStop {
  place: Place;
  meters: number;
}

export function nearestStops(
  origin: UserLocation,
  places: readonly Place[],
  count: number,
): NearestStop[] {
  return places
    .map((place) => ({
      place,
      meters: haversineMeters(origin, { lat: place.lat, lng: place.lng }),
    }))
    .sort((a, b) => a.meters - b.meters)
    .slice(0, count);
}
