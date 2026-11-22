/**
 * Server-side Google Maps helpers: geocoding + distance/duration.
 * Falls back to a haversine estimate when no API key is configured so
 * quotes still function in local/dev without a key.
 */

import { env } from "./env";
import { PublicError } from "./errors";
import { AIRPORTS, SERVICE_AREA_BOUNDS } from "./constants";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  source: "google" | "estimate";
  /** Set when the price couldn't be checked against the addresses. Staff
   * see it before confirming; it is never sent to the customer. */
  review?: string;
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
    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    const loc = data?.results?.[0]?.geometry?.location;
    if (loc) return { lat: loc.lat, lng: loc.lng };
  } catch {
    // fall through
  }
  return null;
}

/** How far the pin-based route may undercut the address-based one before
 * the pins are ignored (formatted addresses can be a ZIP centroid off). */
const PIN_TOLERANCE_METERS = 3 * 1609.344;
const PIN_TOLERANCE_SECONDS = 10 * 60;
/** A pin this close to its geocoded address is the same place. */
const PIN_MATCH_METERS = 1000;

/** Google can pick different roads for the same two places, so a shorter pin
 * route only means tampering if a pin isn't at its written address. */
async function pinsMatchAddresses(ends: [LatLng | null, string][]): Promise<boolean> {
  const matches = await Promise.all(
    ends.map(async ([pin, address]) => {
      if (!pin) return true;
      const written = await geocode(address);
      return !!written && haversine(pin, written) <= PIN_MATCH_METERS;
    }),
  );
  return matches.every(Boolean);
}

type Lookup =
  | { state: "ok"; route: RouteResult }
  /** Google answered, and there is no route for this input. */
  | { state: "rejected" }
  /** Google didn't answer usefully: outage, quota, or key problem. */
  | { state: "unavailable"; reason: string };

async function lookupRoute(
  origin: string,
  dest: string,
  key: string,
): Promise<Lookup> {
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
    if ([400, 413, 414].includes(res.status)) return { state: "rejected" };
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
    if (
      el?.status ||
      ["INVALID_REQUEST", "MAX_ELEMENTS_EXCEEDED", "MAX_DIMENSIONS_EXCEEDED"].includes(
        data?.status,
      )
    ) {
      return { state: "rejected" };
    }
    return { state: "unavailable", reason: String(data?.status ?? res.status) };
  } catch {
    return { state: "unavailable", reason: "request failed" };
  }
}

/** "|" separates multiple places in Distance Matrix, and these prefixes
 * switch it away from reading the text as an address. */
function asAddress(value: string): string {
  return value
    .replace(/\|/g, " ")
    .replace(/\b(place_id|enc):/gi, " ")
    .trim();
}

/** "123 Main St, City, CA ..." geocodes to the door. Names, cities and ZIPs
 * can land miles from the place the customer actually picked. */
function isStreetAddress(value: string): boolean {
  return (
    /^\d+[A-Za-z]?(-\d+)?\s+[^,]+,/.test(value) ||
    // also with something in front of it: "Suite 4, 1300 First St"
    /\b\d{1,5}[A-Za-z]?\s+([\w.'’-]+\s+){1,4}(st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|wy|ct|court|pkwy|parkway|hwy|highway)\b/i.test(
      value,
    )
  );
}

/** Drops notes typed after a suggested address ("..., CA 94105, USA gate 3"). */
function withoutTrailingNote(value: string): string {
  return /^.*?(?:\b[A-Z]{2} \d{5}(?:-\d{4})?(?:, USA)?|, USA)/.exec(value)?.[0] ?? value;
}

/**
 * Distance Matrix can't place some plain names ("Napa", "Dublin", "OAK") that
 * mean something obvious here. Only used after it has rejected the text.
 */
async function resolveTypedPlace(text: string, key: string): Promise<string | null> {
  const airport = AIRPORTS.find((a) => new RegExp(`^${a.code}( airport)?$`, "i").test(text));
  if (airport) return airport.place;

  const { south, west, north, east } = SERVICE_AREA_BOUNDS;
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", text);
  // US only, like the suggestions box (otherwise "Dublin" is in Ireland).
  url.searchParams.set("components", "country:US");
  url.searchParams.set("bounds", `${south},${west}|${north},${east}`);
  url.searchParams.set("key", key);
  try {
    const res = await fetch(url.toString(), { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const place = (await res.json())?.results?.[0];
    if (!place?.geometry?.location) return null;
    // A whole state or country means it didn't understand the text.
    const types: string[] = place.types ?? [];
    if (types.includes("country") || types.includes("administrative_area_level_1")) return null;
    return `${place.geometry.location.lat},${place.geometry.location.lng}`;
  } catch {
    return null;
  }
}

/**
 * Resolve a route between two points.
 *
 * lat/lng come from the browser and can be forged, while the driver goes to
 * the address. If the pins undercut the route between the addresses:
 *  - street addresses are exact, so the address route is priced;
 *  - vaguer addresses keep the pin price and are flagged for staff, because
 *    repricing those would overcharge honest customers.
 * When Google itself is down we estimate, flag, and keep checkout up.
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

  const from = asAddress(origin.address);
  const to = asAddress(dest.address);
  if (!from || !to) throw new PublicError("Please enter both addresses.");

  if (key) {
    const [typed, byPin] = await Promise.all([
      lookupRoute(from, to, key),
      o || d
        ? lookupRoute(o ? `${o.lat},${o.lng}` : from, d ? `${d.lat},${d.lng}` : to, key)
        : null,
    ]);

    let byAddress = typed;
    const [shortFrom, shortTo] = [withoutTrailingNote(from), withoutTrailingNote(to)];
    if (typed.state === "rejected" && (shortFrom !== from || shortTo !== to)) {
      byAddress = await lookupRoute(shortFrom, shortTo, key);
    }

    if (byAddress.state === "rejected") {
      const [foundFrom, foundTo] = await Promise.all([
        resolveTypedPlace(shortFrom, key),
        resolveTypedPlace(shortTo, key),
      ]);
      if (foundFrom && foundTo) byAddress = await lookupRoute(foundFrom, foundTo, key);
    }

    const pinRoute = byPin?.state === "ok" ? byPin.route : null;

    if (byAddress.state === "ok") {
      const actual = byAddress.route;
      if (!pinRoute) return actual;
      const pinsAgree =
        actual.distanceMeters - pinRoute.distanceMeters <= PIN_TOLERANCE_METERS &&
        actual.durationSeconds - pinRoute.durationSeconds <= PIN_TOLERANCE_SECONDS;
      if (pinsAgree) return pinRoute;
      // Geocode exactly the text that was routed.
      const routedFrom = byAddress === typed ? from : shortFrom;
      const routedTo = byAddress === typed ? to : shortTo;
      if (await pinsMatchAddresses([[o, routedFrom], [d, routedTo]])) return pinRoute;
      // A side without a pin was already routed by its address.
      if ((!o || isStreetAddress(from)) && (!d || isStreetAddress(to))) return actual;
      const miles = (m: number) => (m / 1609.344).toFixed(1);
      return {
        ...pinRoute,
        review: `Priced for ${miles(pinRoute.distanceMeters)} mi, but the written addresses are ${miles(actual.distanceMeters)} mi apart. Check the fare before confirming.`,
      };
    }

    if (byAddress.state === "rejected") {
      if (pinRoute && o && d) {
        return {
          ...pinRoute,
          review:
            "Google couldn't find a written address, so the fare relies on map pins sent by the browser. Check the trip before confirming.",
        };
      }
      throw new PublicError(
        "We couldn't find a route between these addresses. Please pick each address from the suggestions, or contact us for a quote.",
      );
    }

    console.error(
      `[maps] route lookup unavailable (${byAddress.reason}); price is NOT verified against the addresses`,
    );
    if (pinRoute) return { ...pinRoute, review: UNVERIFIED };
  }

  // Ensure we have coordinates for the estimate fallback
  if (!o) o = await geocode(origin.address);
  if (!d) d = await geocode(dest.address);
  if (o && d) return { ...estimateRoute(o, d), review: UNVERIFIED };

  // Last-resort constant so the flow never hard-fails
  return { distanceMeters: 24140, durationSeconds: 2400, source: "estimate", review: UNVERIFIED };
}

const UNVERIFIED =
  "Google Maps was unavailable, so this fare is an unverified estimate. Check the distance before confirming.";
