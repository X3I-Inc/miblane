import "server-only";
import { prisma } from "./prisma";
import { getRoute } from "./maps";
import { resolvePlace, type PlaceCheck, type TripPlace } from "./places";
import { readToken, signToken } from "./signed-token";
import { StaleQuoteError } from "./errors";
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

/** The only place a trip costs Google lookups. */
export async function createTripQuote(input: TripRequest): Promise<IssuedQuote> {
  const { bookingType, vehicleGroup } = input;
  const [pickup, dropoff] = await Promise.all([
    resolvePlace(input.pickup),
    // An hourly trip has no drop-off; one left in the form mustn't be priced or dispatched.
    bookingType !== "HOURLY" && input.dropoff ? resolvePlace(input.dropoff) : undefined,
  ]);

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
    pickupAt: new Date(input.pickupAt).toISOString(),
    returnAt:
      bookingType === "ROUND_TRIP" && input.returnAt
        ? new Date(input.returnAt).toISOString()
        : undefined,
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
  unverified: "couldn't be verified because Google Maps was down, and is shown as the customer wrote it",
};

/** The staff-only warning. The signed quote holds just the codes, because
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
  return notes.join(" ") || undefined;
}
