/**
 * Trip times belong to the place they happen at: pickup in the pickup's
 * timezone, the return in the drop-off's, where it starts. The browser's
 * timezone never matters. Safe to import from the client.
 */

import { SF_TIME_ZONE, formatDateTime } from "./utils";

export interface TripTimeZones {
  pickup?: string;
  dropoff?: string;
}

/** A date and time as picked, with no timezone: "2026-12-15T15:00". */
export const WALL_TIME = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isTimeZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || !zone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Each state's main timezone, for when Google names none (Geocoding, or an outage). */
const STATE_TIME_ZONES: Record<string, string> = {
  "America/Los_Angeles": "CA NV OR WA",
  "America/Denver": "CO ID MT NM UT WY",
  "America/Phoenix": "AZ",
  "America/Chicago": "AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI",
  "America/New_York": "CT DC DE FL GA IN KY MA MD ME MI NC NH NJ NY OH PA RI SC VA VT WV",
  "America/Anchorage": "AK",
  "Pacific/Honolulu": "HI",
};

/** "FL" → "America/New_York". */
export function stateTimeZone(state: string | undefined): string | undefined {
  if (!state) return undefined;
  return Object.keys(STATE_TIME_ZONES).find((zone) =>
    STATE_TIME_ZONES[zone].split(" ").includes(state.toUpperCase()),
  );
}

/** The zone of the state an address names ("..., Miami, FL 33139"), if it names one. */
export function timeZoneFromAddress(text: string): string | undefined {
  const state = /,\s*([A-Z]{2})(?:\s+\d{5}(?:-\d{4})?)?\s*(?:,\s*USA)?\s*$/.exec(text.trim())?.[1];
  return stateTimeZone(state);
}

/** What a clock in `zone` reads at that instant, as a wall time. */
export function wallTimeIn(at: Date, zone: string = SF_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

/**
 * The instant a wall time means in `zone`, or null if that zone skips it
 * (2:30 AM when clocks go forward). A time that happens twice means the first.
 */
export function fromWallTime(wall: string, zone: string = SF_TIME_ZONE): Date | null {
  if (!WALL_TIME.test(wall)) return null;
  const asUtc = Date.parse(`${wall}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  // The offsets a day either side cover any clock change in between.
  const candidates = [asUtc - DAY_MS, asUtc + DAY_MS]
    .map((near) => asUtc - (Date.parse(`${wallTimeIn(new Date(near), zone)}:00Z`) - near))
    .sort((a, b) => a - b)
    .map((ms) => new Date(ms));
  return candidates.find((at) => wallTimeIn(at, zone) === wall) ?? null;
}

/** "Mountain Standard Time" */
export function timeZoneName(at: Date | string, zone: string = SF_TIME_ZONE): string {
  return (
    new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "long" })
      .formatToParts(new Date(at))
      .find((p) => p.type === "timeZoneName")?.value ?? zone
  );
}

/** The zones a booking was made in. Bookings from before they were saved have none. */
export function getTripTimeZones(breakdown: unknown): TripTimeZones {
  const zones = (breakdown as { timeZones?: TripTimeZones } | null)?.timeZones;
  return {
    pickup: isTimeZone(zones?.pickup) ? zones.pickup : undefined,
    dropoff: isTimeZone(zones?.dropoff) ? zones.dropoff : undefined,
  };
}

export interface TripTime {
  key: "pickup" | "return";
  label: string;
  at: Date | string;
  /** Unset when it was never known, which means San Francisco time. */
  zone?: string;
}

export function getTripTimes(
  trip: { pickupAt: Date | string; returnAt?: Date | string | null },
  zones: TripTimeZones,
): TripTime[] {
  const times: TripTime[] = [
    { key: "pickup", label: "Pickup time", at: trip.pickupAt, zone: zones.pickup },
  ];
  if (trip.returnAt) {
    times.push({ key: "return", label: "Return pickup", at: trip.returnAt, zone: zones.dropoff });
  }
  return times;
}

/** For customers: the time there, and a subscript naming the timezone. */
export function customerTime({ key, at, zone }: TripTime): { time: string; note: string } {
  const where = key === "pickup" ? "pickup location" : "drop-off location";
  return {
    time: formatDateTime(at, zone),
    note: zone ? `${timeZoneName(at, zone)}, at the ${where}` : "San Francisco time",
  };
}

export const LOCAL_TIMES_NOTE = "Times are local to each location.";

export interface StaffTimeLabels {
  pickupLocation: string;
  dropoffLocation: string;
  sanFrancisco: string;
}

export const STAFF_TIME_LABELS: StaffTimeLabels = {
  pickupLocation: "pickup location",
  dropoffLocation: "drop-off location",
  sanFrancisco: "San Francisco time",
};

/** For staff: the time there and in San Francisco, saying which is which. */
export function staffTime(
  { key, at, zone }: TripTime,
  labels: StaffTimeLabels = STAFF_TIME_LABELS,
): string {
  const inSf = formatDateTime(at);
  if (!zone) return `${inSf} (${labels.sanFrancisco})`;
  const there = formatDateTime(at, zone);
  const where = key === "pickup" ? labels.pickupLocation : labels.dropoffLocation;
  return there === inSf
    ? `${there} (${where}, ${labels.sanFrancisco})`
    : `${there} (${where}) · ${inSf} (${labels.sanFrancisco})`;
}
