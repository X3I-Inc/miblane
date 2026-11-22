import "server-only";
import { env } from "./env";
import { PublicError } from "./errors";
import { AIRPORTS, SERVICE_AREA_BOUNDS, isAirportPlace } from "./constants";
import { formatPlaceAddress } from "./place-address";
import { isTimeZone } from "./trip-time";
import { isFeatureId, type LatLng } from "./maps";

/** What the browser may send about a place. */
export interface PlaceInput {
  placeId?: string;
  /** The text in the box. It is never priced: it is only looked up when
   * suggestions were unavailable, or shown marked as unverified when Google
   * is down altogether. */
  text: string;
  /** Suggestions weren't working, so nothing could be picked. */
  typed?: boolean;
  /** The picked pin. Never priced unless Google is down; see RouteEnd. */
  hint?: LatLng;
}

export type PlaceCheck = "fallback" | "typed" | "inexact" | "unverified";

/** A place as the server resolved it. */
export interface TripPlace {
  placeId?: string;
  address: string;
  location?: LatLng;
  hint?: LatLng;
  /** Unknown only when Google was down. Times are San Francisco's then. */
  timeZone?: string;
  isAirport: boolean;
  checks: PlaceCheck[];
}

interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface FoundPlace {
  name?: string;
  formatted_address: string;
  address_components: AddressComponent[];
  location: LatLng;
  types: string[];
  timeZone?: string;
  /** Google could only match part of the text. */
  partial?: boolean;
}

type Lookup<T> =
  | { state: "ok"; value: T }
  /** Google answered, and this input is no good. */
  | { state: "rejected" }
  /** Google didn't answer usefully: outage, quota, or key problem. */
  | { state: "unavailable" };

const LOOKUP_TIMEOUT_MS = 4000;

/** Always resolvable. */
const CONTROL_PLACE_ID = "ChIJVVVVVYx3j4ARP-3NGldc8qQ"; // SFO
const CONTROL_TEXT = "San Francisco International Airport";

const NOT_FOUND =
  "We couldn't find one of these addresses. Please pick it from the suggestions again, or contact us for a quote.";

const PLACE_FIELDS = [
  "displayName",
  "formattedAddress",
  "addressComponents",
  "location",
  "types",
  "timeZone",
];

interface PlacesApiPlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  addressComponents?: { longText?: string; shortText?: string; types?: string[] }[];
  location?: { latitude?: number; longitude?: number };
  types?: string[];
  timeZone?: { id?: string };
}

function fromPlacesApi(place: PlacesApiPlace): FoundPlace | null {
  const { latitude, longitude } = place.location ?? {};
  // Without an address the driver would only get a name.
  if (!place.formattedAddress || latitude == null || longitude == null) return null;
  return {
    name: place.displayName?.text,
    formatted_address: place.formattedAddress,
    address_components: (place.addressComponents ?? []).map((c) => ({
      long_name: c.longText ?? "",
      short_name: c.shortText ?? c.longText ?? "",
      // Google leaves this out on some components (the Ferry Building's).
      types: c.types ?? [],
    })),
    location: { lat: latitude, lng: longitude },
    types: place.types ?? [],
    timeZone: place.timeZone?.id,
  };
}

/** Google Places API (New). regionCode makes the text identical to what the
 * autocomplete widget shows; without it most addresses gain ", USA". Check
 * changes against the widget itself: PlacesService.getDetails differs from it. */
async function placeDetails(placeId: string, key: string): Promise<Lookup<FoundPlace>> {
  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en&regionCode=US`,
      {
        headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": PLACE_FIELDS.join(",") },
        cache: "no-store",
        signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      },
    );
    const data = await res.json();
    if (res.ok) {
      const found = fromPlacesApi(data);
      return found ? { state: "ok", value: found } : { state: "rejected" };
    }
    // A bad key is also a 400, so only trust one that names the place ID.
    if (
      data.error?.status === "NOT_FOUND" ||
      (res.status === 400 && /place id/i.test(data.error?.message ?? ""))
    ) {
      return { state: "rejected" };
    }
    console.error(`[places] details unavailable (${data.error?.status ?? res.status})`);
  } catch {
    console.error("[places] details request failed");
  }
  return { state: "unavailable" };
}

/** Stands in for Geocoding when that alone is down. */
async function searchText(
  text: string,
  key: string,
): Promise<Lookup<FoundPlace & { placeId: string }>> {
  const { south, west, north, east } = SERVICE_AREA_BOUNDS;
  try {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": ["id", ...PLACE_FIELDS].map((f) => `places.${f}`).join(","),
      },
      body: JSON.stringify({
        textQuery: text,
        languageCode: "en",
        regionCode: "US",
        pageSize: 1,
        locationBias: {
          rectangle: {
            low: { latitude: south, longitude: west },
            high: { latitude: north, longitude: east },
          },
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });
    const data = await res.json();
    if (res.ok) {
      const first: PlacesApiPlace | undefined = data.places?.[0];
      const found = first && fromPlacesApi(first);
      return found && first.id
        ? { state: "ok", value: { ...found, placeId: first.id } }
        : { state: "rejected" };
    }
    console.error(`[places] text search unavailable (${data.error?.status ?? res.status})`);
  } catch {
    console.error("[places] text search request failed");
  }
  return { state: "unavailable" };
}

async function geocode(
  query: Record<string, string>,
  key: string,
): Promise<Lookup<FoundPlace & { placeId: string }>> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  for (const [name, value] of Object.entries({ ...query, language: "en", key })) {
    url.searchParams.set(name, value);
  }
  try {
    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });
    const data = await res.json();
    const found = data.results?.[0];
    if (data.status === "OK" && found?.geometry?.location) {
      return {
        state: "ok",
        value: {
          placeId: found.place_id,
          formatted_address: found.formatted_address,
          address_components: found.address_components ?? [],
          location: found.geometry.location,
          types: found.types ?? [],
          partial: !!found.partial_match,
        },
      };
    }
    if (["ZERO_RESULTS", "INVALID_REQUEST", "NOT_FOUND"].includes(data.status)) {
      return { state: "rejected" };
    }
    console.error(`[places] geocoding unavailable (${data.status ?? res.status})`);
  } catch {
    console.error("[places] geocoding request failed");
  }
  return { state: "unavailable" };
}

/** Each state's main timezone. Only for the Geocoding fallback, which gives none. */
const STATE_TIME_ZONES: Record<string, string> = {
  "America/Los_Angeles": "CA NV OR WA",
  "America/Denver": "CO ID MT NM UT WY",
  "America/Phoenix": "AZ",
  "America/Chicago": "AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI",
  "America/New_York": "CT DC DE FL GA IN KY MA MD ME MI NC NH NJ NY OH PA RI SC VA VT WV",
  "America/Anchorage": "AK",
  "Pacific/Honolulu": "HI",
};

function timeZoneOf(found: FoundPlace): string | undefined {
  if (isTimeZone(found.timeZone)) return found.timeZone;
  const state = stateOf(found);
  return Object.keys(STATE_TIME_ZONES).find(
    (zone) => !!state && STATE_TIME_ZONES[zone].split(" ").includes(state),
  );
}

/** Drops notes typed after an address ("..., CA 94105, USA gate 3"). */
function withoutTrailingNote(value: string): string {
  return /^.*?(?:\b[A-Z]{2} \d{5}(?:-\d{4})?(?:, USA)?|, USA)/.exec(value)?.[0] ?? value;
}

function toTripPlace(found: FoundPlace, placeId: string, checks: PlaceCheck[]): TripPlace {
  const country = found.address_components.find((c) => c.types.includes("country"));
  if (country && country.short_name !== "US") {
    throw new PublicError("We only book trips in the United States.");
  }
  // A whole state would be priced to its midpoint.
  if (found.types.some((t) => t === "country" || t === "administrative_area_level_1")) {
    throw new PublicError("Please pick a more specific address, such as a city, venue or street.");
  }
  const address = formatPlaceAddress(found);
  return {
    placeId,
    address,
    location: found.location,
    timeZone: timeZoneOf(found),
    // The name alone misses hotels like "Super 8 ... Oakland Airport", so use the type too.
    isAirport: !!isAirportPlace(address) && !found.types.includes("lodging"),
    checks,
  };
}

function stateOf(found: FoundPlace): string | undefined {
  return found.address_components.find((c) => c.types.includes("administrative_area_level_1"))
    ?.short_name;
}

/** Where Google puts this text, as a map app would for the driver. */
async function findByText(
  text: string,
  key: string,
): Promise<Lookup<FoundPlace & { placeId: string }>> {
  const { south, west, north, east } = SERVICE_AREA_BOUNDS;
  const found = await geocode(
    { address: text, components: "country:US", bounds: `${south},${west}|${north},${east}` },
    key,
  );
  return found.state === "unavailable" ? searchText(text, key) : found;
}

/** Tells a real outage from input that upsets Google, which mustn't buy the
 * fixed estimate. It tests the kind of lookup that failed, since text lookups
 * can be down while lookups by ID still work. */
async function googleAnswers(key: string, failed: "id" | "text"): Promise<boolean> {
  if (failed === "text") {
    return (await findByText(CONTROL_TEXT, key)).state !== "unavailable";
  }
  const controls = await Promise.all([
    placeDetails(CONTROL_PLACE_ID, key),
    geocode({ place_id: CONTROL_PLACE_ID }, key),
  ]);
  return controls.some((lookup) => lookup.state !== "unavailable");
}

/**
 * Turns the customer's choice into the address and location we price and
 * dispatch. Both always come from Google, never from the browser, and always
 * describe the same spot:
 *  - an ID naming one of Google's places gives both;
 *  - any other ID gives only the address, and that text is then located
 *    (see isFeatureId).
 *
 * When Google is down the booking still goes through, flagged for staff:
 *  - Places down: Geocoding resolves the same ID, minus the venue name;
 *  - Geocoding down: Places Text Search locates text instead;
 *  - everything down: there is no location, so the route is a fixed estimate
 *    and the text is saved marked as unverified.
 */
export async function resolvePlace(input: PlaceInput): Promise<TripPlace> {
  const unverified = (text: string): TripPlace => ({
    address: `Unverified: ${text}`.slice(0, 300),
    hint: input.hint,
    // Only the text is left to spot an airport with.
    isAirport: !!isAirportPlace(text),
    checks: ["unverified"],
  });
  const key = env.googleMapsServerKey;
  if (!key) return unverified(input.text);

  let { placeId } = input;
  const checks: PlaceCheck[] = [];
  let found: FoundPlace | undefined;

  if (!placeId) {
    // Geocoding reads a bare "OAK" as a precinct in Nebraska.
    const airport = AIRPORTS.find(({ code }) =>
      new RegExp(`^${code}( airport)?$`, "i").test(input.text),
    );
    let typed = await findByText(airport?.place ?? input.text, key);
    const trimmed = withoutTrailingNote(input.text);
    if (typed.state === "rejected" && trimmed !== input.text) {
      typed = await findByText(trimmed, key);
    }
    if (typed.state === "rejected") throw new PublicError(NOT_FOUND);
    if (typed.state === "ok") {
      found = typed.value;
      placeId = typed.value.placeId;
      checks.push("typed");
    }
  }

  if (placeId) {
    const details = await placeDetails(placeId, key);
    if (details.state === "ok") {
      found = details.value;
    } else {
      if (details.state === "rejected" && !found) throw new PublicError(NOT_FOUND);
      if (!found) {
        const byId = await geocode({ place_id: placeId }, key);
        if (byId.state === "rejected") throw new PublicError(NOT_FOUND);
        if (byId.state === "ok") found = byId.value;
      }
      if (found) checks.push("fallback");
    }
  }

  if (found && placeId) {
    if (isFeatureId(placeId)) return toTripPlace(found, placeId, checks);

    const text = found.formatted_address;
    const located = await findByText(text, key);
    if (located.state === "rejected") throw new PublicError(NOT_FOUND);
    if (located.state === "ok") {
      const at = located.value;
      if (at.partial) checks.push("inexact");
      return toTripPlace(
        {
          ...at,
          // Its own first part, as the ID's name could be another place's.
          name: text.split(",")[0],
          formatted_address: text,
          timeZone: at.timeZone ?? (stateOf(at) === stateOf(found) ? found.timeZone : undefined),
        },
        placeId,
        checks,
      );
    }
  }

  // With no ID, or an ID whose address then had to be located, the text lookup failed.
  const failed = !placeId || found ? "text" : "id";
  if (await googleAnswers(key, failed)) throw new PublicError(NOT_FOUND);
  console.error("[places] Google Maps is down; saving an unverified address");
  return unverified(found?.formatted_address ?? input.text);
}
