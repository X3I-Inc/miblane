/**
 * Server-side Google Maps routing between places the server resolved.
 * Falls back to an estimate when Google is unavailable (or no API key is
 * configured) so quotes still function; those fares are flagged for staff.
 */

import { env } from "./env";
import { PublicError } from "./errors";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  source: "google" | "estimate";
}

/**
 * True for an ID that just names one of Google's places ("ChIJ..."). Others
 * are built from parts (a house number, streets, a city, coordinates) that
 * anyone can recombine, and then Google's address and location for them can
 * be miles apart. Those may never be priced by the ID.
 */
export function isFeatureId(placeId: string): boolean {
  if (!/^ChIJ[A-Za-z0-9_-]{23}$/.test(placeId)) return false;
  const bytes = Buffer.from(placeId, "base64url");
  // Two fixed 64-bit numbers, and no room for anything else.
  return bytes.length === 20 && bytes[11] === 0x11;
}

interface RouteEnd {
  placeId?: string;
  location?: LatLng;
  /** The browser's pin, only set when Google couldn't locate the place. It
   * can be forged, so it may only raise the outage estimate, never lower it. */
  hint?: LatLng;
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

/** Last resort when nothing could be located, so the flow never hard-fails. */
const UNKNOWN_ROUTE: RouteResult = {
  distanceMeters: 24140,
  durationSeconds: 2400,
  source: "estimate",
};

type Lookup =
  | { state: "ok"; route: RouteResult }
  /** Google answered, and there is no route for this input. */
  | { state: "rejected" }
  /** Google didn't answer usefully: outage, quota, or key problem. */
  | { state: "unavailable"; reason: string };

async function lookupRoute(origin: string, dest: string, key: string): Promise<Lookup> {
  const url = new URL("https://maps.googleapis.com/maps/api/distancematrix/json");
  url.searchParams.set("origins", origin);
  url.searchParams.set("destinations", dest);
  url.searchParams.set("units", "imperial");
  url.searchParams.set("departure_time", "now");
  url.searchParams.set("key", key);
  try {
    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    const el = data?.rows?.[0]?.elements?.[0];
    if (el?.status === "OK") {
      return {
        state: "ok",
        route: {
          distanceMeters: el.distance.value,
          durationSeconds: el.duration_in_traffic?.value ?? el.duration.value,
          source: "google",
        },
      };
    }
    if (el?.status || data?.status === "INVALID_REQUEST") return { state: "rejected" };
    return { state: "unavailable", reason: String(data?.status ?? res.status) };
  } catch {
    return { state: "unavailable", reason: "request failed" };
  }
}

/**
 * Coordinates are routed rather than place IDs, because Google sends IDs to a
 * venue's entrance: Muir Woods is 1.8 miles and 14 minutes shorter that way.
 * The IDs are only tried for a point that has no road to it.
 */
export async function getRoute(origin: RouteEnd, dest: RouteEnd): Promise<RouteResult> {
  const { location: o } = origin;
  const { location: d } = dest;
  if (!o || !d) {
    const from = o ?? origin.hint;
    const to = d ?? dest.hint;
    if (!from || !to) return UNKNOWN_ROUTE;
    const estimate = estimateRoute(from, to);
    return estimate.distanceMeters > UNKNOWN_ROUTE.distanceMeters ? estimate : UNKNOWN_ROUTE;
  }

  const key = env.googleMapsServerKey;
  if (!key) return estimateRoute(o, d);

  let found = await lookupRoute(`${o.lat},${o.lng}`, `${d.lat},${d.lng}`, key);
  const [fromId, toId] = [origin.placeId, dest.placeId];
  if (found.state === "rejected" && fromId && toId && isFeatureId(fromId) && isFeatureId(toId)) {
    found = await lookupRoute(`place_id:${fromId}`, `place_id:${toId}`, key);
  }

  if (found.state === "ok") return found.route;
  if (found.state === "rejected") {
    throw new PublicError(
      "We couldn't find a route between these addresses. Please pick different addresses, or contact us for a quote.",
    );
  }
  console.error(`[maps] route lookup unavailable (${found.reason}); fare is an estimate`);
  return estimateRoute(o, d);
}
