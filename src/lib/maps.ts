/**
 * Server-side Google Maps helpers: geocoding + distance/duration.
 * Falls back to a haversine estimate when no API key is configured so
 * quotes still function in local/dev without a key.
 */

import { env } from "./env";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  source: "google" | "estimate";
}

const EARTH_RADIUS_M = 6371000;

function haversine(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Straight-line estimate inflated to approximate real road distance/time. */
function estimateRoute(origin: LatLng, dest: LatLng): RouteResult {
  const straight = haversine(origin, dest);
  const roadFactor = 1.3;
  const distanceMeters = Math.round(straight * roadFactor);
  // Assume ~28 mph blended Bay Area average
  const metersPerSecond = (28 * 1609.344) / 3600;
  const durationSeconds = Math.round(distanceMeters / metersPerSecond);
  return { distanceMeters, durationSeconds, source: "estimate" };
}

export async function geocode(address: string): Promise<LatLng | null> {
  const key = env.googleMapsServerKey;
  if (!key) return null;
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", address);
  url.searchParams.set("region", "us");
  url.searchParams.set("key", key);
  try {
    const res = await fetch(url.toString(), { cache: "no-store" });
    const data = await res.json();
    const loc = data?.results?.[0]?.geometry?.location;
    if (loc) return { lat: loc.lat, lng: loc.lng };
  } catch {
    // fall through
  }
  return null;
}

/**
 * Resolve a route between two points. Uses lat/lng when provided,
 * otherwise geocodes the address strings.
 */
export async function getRoute(
  origin: { address: string; lat?: number; lng?: number },
  dest: { address: string; lat?: number; lng?: number },
): Promise<RouteResult> {
  const key = env.googleMapsServerKey;

  let o: LatLng | null =
    origin.lat != null && origin.lng != null
      ? { lat: origin.lat, lng: origin.lng }
      : null;
  let d: LatLng | null =
    dest.lat != null && dest.lng != null
      ? { lat: dest.lat, lng: dest.lng }
      : null;

  if (key) {
    // Prefer Distance Matrix with the raw addresses for road-accurate results
    const url = new URL(
      "https://maps.googleapis.com/maps/api/distancematrix/json",
    );
    url.searchParams.set(
      "origins",
      o ? `${o.lat},${o.lng}` : origin.address,
    );
    url.searchParams.set(
      "destinations",
      d ? `${d.lat},${d.lng}` : dest.address,
    );
    url.searchParams.set("units", "imperial");
    url.searchParams.set("departure_time", "now");
    url.searchParams.set("key", key);
    try {
      const res = await fetch(url.toString(), { cache: "no-store" });
      const data = await res.json();
      const el = data?.rows?.[0]?.elements?.[0];
      if (el?.status === "OK") {
        return {
          distanceMeters: el.distance.value,
          durationSeconds:
            el.duration_in_traffic?.value ?? el.duration.value,
          source: "google",
        };
      }
    } catch {
      // fall through to estimate
    }
  }

  // Ensure we have coordinates for the estimate fallback
  if (!o) o = await geocode(origin.address);
  if (!d) d = await geocode(dest.address);
  if (o && d) return estimateRoute(o, d);

  // Last-resort constant so the flow never hard-fails
  return { distanceMeters: 24140, durationSeconds: 2400, source: "estimate" };
}
