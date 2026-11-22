import "server-only";
import { prisma } from "./prisma";
import { getRoute } from "./maps";
import { resolvePlace, type PlaceCheck, type TripPlace } from "./places";
import { readToken, signToken } from "./signed-token";
import { PublicError, StaleQuoteError } from "./errors";
import { MIN_ADVANCE_HOURS } from "./constants";
import { fromWallTime, type TripTimeZones } from "./trip-time";
import { toNumber } from "./utils";
import type { TripRequest } from "./validation";

/** How long a quoted route can be booked. */
const QUOTE_TTL_MS = 30 * 60 * 1000;

/**
 * Everything about a trip that affects its price. It is signed and handed to
 * the browser, so checkout never takes any of this from the customer.
 * Vehicle, tip and add-ons are chosen afterwards and priced from it.
 */
export interface TripQuote {
  bookingType: TripRequest["bookingType"];
  vehicleGroup: TripRequest["vehicleGroup"];
  pickup: TripPlace;
  dropoff?: TripPlace;
  pickupAt: string;
  returnAt?: string;
  hours?: number;
  distanceMeters: number;
  durationSeconds: number;
  routeSource: "google" | "estimate" | "none";
  isAirport: boolean;
  eventId?: string;
  eventSurcharge: number;
}

export interface IssuedQuote {
  trip: TripQuote;
  token: string;
  expiresAt: number;
}

/** A place for the quote that follows. Fallback results aren't worth keeping. */
export function signPlace(place: TripPlace): string | null {
  return place.checks.length ? null : signToken("place.v1", place, Date.now() + QUOTE_TTL_MS);
}

async function getPlace(input: TripRequest["pickup"]): Promise<TripPlace> {
  if (input.placeId && input.resolved) {
    const signed = readToken<TripPlace>("place.v1", input.resolved);
    if (signed?.data.placeId === input.placeId) return signed!.data;
  }
  return resolvePlace(input);
}

function toInstant(wall: string, zone: string | undefined, which: string): Date {
  const at = fromWallTime(wall, zone);
  if (!at) {
    throw new PublicError(
      `That ${which} time doesn't exist there on that date (clocks change). Please choose another time.`,
    );
  }
  return at;
}

export function getTimeZones(trip: TripQuote): TripTimeZones {
  return { pickup: trip.pickup.timeZone, dropoff: trip.dropoff?.timeZone };
}

/** The only place a trip costs Google lookups, besides /api/place. */
export async function createTripQuote(input: TripRequest): Promise<IssuedQuote> {
  const { bookingType, vehicleGroup } = input;
  const [pickup, dropoff] = await Promise.all([
    getPlace(input.pickup),
    // An hourly trip has no drop-off; one left in the form mustn't be priced or dispatched.
    bookingType !== "HOURLY" && input.dropoff ? getPlace(input.dropoff) : undefined,
  ]);

  const pickupAt = toInstant(input.pickupAt, pickup.timeZone, "pickup");
  if (pickupAt.getTime() < Date.now() + MIN_ADVANCE_HOURS * 60 * 60 * 1000) {
    throw new PublicError(
      `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    );
  }
  // The return sets off from the drop-off, so it's on that place's clock.
  const returnAt =
    bookingType === "ROUND_TRIP" && input.returnAt
      ? toInstant(input.returnAt, dropoff?.timeZone, "return")
      : undefined;
  if (returnAt && returnAt <= pickupAt) {
    throw new PublicError("Return date/time must be after pickup");
  }

  // Charter bus is a request-a-quote flow: no fixed price is ever shown, so
  // there's no reason to pay for a route lookup.
  const route =
    vehicleGroup !== "BUS" && dropoff ? await getRoute(pickup, dropoff) : null;

  const event = input.eventId
    ? await prisma.event.findUnique({ where: { id: input.eventId } })
    : null;

  const trip: TripQuote = {
    bookingType,
    vehicleGroup,
    pickup,
    dropoff,
    pickupAt: pickupAt.toISOString(),
    returnAt: returnAt?.toISOString(),
    hours: bookingType === "HOURLY" ? input.hours : undefined,
    distanceMeters: route?.distanceMeters ?? 0,
    durationSeconds: route?.durationSeconds ?? 0,
    routeSource: route?.source ?? "none",
    isAirport: bookingType === "AIRPORT_TRANSFER" || pickup.isAirport || !!dropoff?.isAirport,
    eventId: event?.id,
    eventSurcharge: event?.status === "PUBLISHED" ? toNumber(event.surcharge) : 0,
  };

  const expiresAt = Date.now() + QUOTE_TTL_MS;
  return { trip, token: signToken("trip-quote.v1", trip, expiresAt), expiresAt };
}

export function readTripQuote(token: string): IssuedQuote {
  const signed = readToken<TripQuote>("trip-quote.v1", token);
  if (!signed) {
    throw new StaleQuoteError(
      "QUOTE_EXPIRED",
      "Your quote expired. We're refreshing the price.",
    );
  }
  return { trip: signed.data, token, expiresAt: signed.expiresAt };
}

const PLACE_REVIEW: Record<PlaceCheck, string> = {
  fallback:
    "was looked up without Google Places, so it may lack the venue name and the airport fee may be wrong",
  typed: "was typed because suggestions weren't working, and Google chose the closest match",
  inexact: "was only partly matched by Google, so the distance may be wrong",
  unverified: "couldn't be verified because Google Maps was down, and is shown as the customer wrote it",
};

/** The staff-only warning, saved in English. The signed quote holds just the codes, because
 * customers can read it. */
export function getTripReview(trip: TripQuote): string | undefined {
  const notes: string[] = [];
  if (trip.routeSource === "estimate") {
    notes.push(
      "Google Maps was unavailable, so this fare is an unverified estimate. Check the distance before confirming.",
    );
  }
  for (const [label, place] of [
    ["The pickup", trip.pickup],
    ["The drop-off", trip.dropoff],
  ] as const) {
    for (const check of place?.checks ?? []) {
      notes.push(`${label} ${PLACE_REVIEW[check]}. Check it before confirming.`);
    }
  }
  const places = [trip.pickup, trip.dropoff];
  if (places.some((place) => place?.checks.some((c) => c === "fallback" || c === "unverified"))) {
    notes.push("The timezone may be wrong too, so confirm the time with the customer.");
  }
  return notes.join(" ") || undefined;
}
