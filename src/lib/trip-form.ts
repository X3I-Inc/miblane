/**
 * Trip-entry rules shared by the hero booking widget and the /book planner.
 * Pure, so safe to import from the client and to test.
 *
 * pickupAt/returnAt are the clock times at the pickup and at the drop-off,
 * with no timezone. The server turns them into instants using each place's
 * own zone, so the customer's browser timezone never matters, and changing
 * a place keeps the time they chose.
 */

import type { BookingDraft } from "./booking-draft";
import { MIN_ADVANCE_HOURS } from "./constants";
import type { TripTimeZones } from "./trip-time";
import { fromWallTime } from "./trip-time";

export function splitDT(v: string) {
  const [date = "", time = ""] = v.split("T");
  return { date, time };
}

export function joinDT(date: string, time: string) {
  return date ? `${date}T${time || "12:00"}` : "";
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Milliseconds of a wall-clock time, compared only with other wall-clock times. */
const wallMs = (wall: string) => Date.parse(`${wall}:00Z`);
/** A wall-clock "YYYY-MM-DDTHH:mm" moved by `ms`, with no timezone involved. */
function shiftWall(wall: string, ms: number): string {
  return new Date(wallMs(wall) + ms).toISOString().slice(0, 16);
}

/**
 * The return after the pickup moves. A return the new pickup would reach or
 * pass keeps the time the customer chose and the same number of days after
 * the pickup as before (a day later still if that isn't after the pickup).
 */
export function returnAfterPickupMove(
  prevPickup: string,
  nextPickup: string,
  returnAt: string,
): string {
  if (!returnAt || !nextPickup || returnAt > nextPickup) return returnAt;
  const dayOf = (wall: string) => wallMs(`${splitDT(wall).date}T00:00`);
  const daysAfter =
    prevPickup && prevPickup < returnAt
      ? Math.round((dayOf(returnAt) - dayOf(prevPickup)) / DAY_MS)
      : 0;
  const date = shiftWall(`${splitDT(nextPickup).date}T00:00`, daysAfter * DAY_MS).slice(0, 10);
  const moved = joinDT(date, splitDT(returnAt).time);
  return moved > nextPickup ? moved : shiftWall(moved, DAY_MS);
}

/** The first thing the trip still needs, worded for the customer. */
export function missingTripDetail(d: BookingDraft): string | null {
  if (!d.pickupAddress.trim()) return "Please enter a pickup location.";
  if (d.type !== "HOURLY" && !d.dropoffAddress.trim()) return "Please enter a drop-off location.";
  if (!d.pickupAt || !splitDT(d.pickupAt).date) return "Please choose a pickup date and time.";
  if (d.type === "ROUND_TRIP" && (!d.returnAt || !splitDT(d.returnAt).date))
    return "Please choose a return date and time.";
  return null;
}

/**
 * What's wrong with the trip's times, judged in each place's own zone.
 * Until a zone is known, the server checks these against the real one.
 */
export function tripTimeError(
  d: BookingDraft,
  zones: TripTimeZones,
  now: Date = new Date(),
): string | null {
  const pickupTime = zones.pickup && d.pickupAt ? fromWallTime(d.pickupAt, zones.pickup) : undefined;
  if (pickupTime === null)
    return "That pickup time doesn't exist there on that date (clocks change). Please choose another time.";
  if (pickupTime && pickupTime.getTime() < now.getTime() + MIN_ADVANCE_HOURS * 60 * 60 * 1000)
    return `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance. Please choose a later pickup time.`;

  if (d.type === "ROUND_TRIP" && d.returnAt) {
    const returnTime = zones.dropoff ? fromWallTime(d.returnAt, zones.dropoff) : undefined;
    if (returnTime === null)
      return "That return time doesn't exist there on that date (clocks change). Please choose another time.";
    if (pickupTime && returnTime && returnTime <= pickupTime)
      return "Return date/time must be after pickup.";
  }
  return null;
}

export type PlaceRole = "pickup" | "drop-off";

/** The places the trip uses, in the order the customer fills them. */
function tripPlaces(d: BookingDraft) {
  return [
    ["pickup", d.pickupAddress, d.pickupPlaceId],
    ["drop-off", d.type === "HOURLY" ? "" : d.dropoffAddress, d.dropoffPlaceId],
  ] as const;
}

/**
 * A place typed rather than picked from the suggestions, unless `typedOk`
 * says it may go as typed (suggestions weren't working for it).
 */
export function unpickedPlace(
  d: BookingDraft,
  typedOk: (text: string) => boolean,
): { which: PlaceRole; text: string } | null {
  for (const [which, text, placeId] of tripPlaces(d)) {
    if (text.trim() && !placeId && !typedOk(text)) return { which, text };
  }
  return null;
}

/** The draft as it should be quoted: flags any place that goes as typed. */
export function quotableDraft(d: BookingDraft): BookingDraft {
  const typedPlaces = tripPlaces(d).some(([, text, placeId]) => !!text.trim() && !placeId);
  return { ...d, typedPlaces };
}
