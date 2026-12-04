/**
 * Pure pieces of the two-step /book page: step 1 plans the trip and picks a
 * vehicle, step 2 is checkout. Safe to import from the client.
 */

import type { BookingType } from "./booking-draft";
import {
  CHAUFFEUR_CATEGORY_BY_SLUG,
  CHAUFFEUR_CATEGORY_LABELS,
  CHAUFFEUR_CATEGORY_ORDER,
} from "./constants";
import { round2 } from "./utils";

export interface LineItem {
  key: string;
  label: string;
  amount: number;
  meta?: string;
}
export interface Breakdown {
  lineItems: LineItem[];
  subtotal: number;
  gratuity: number;
  gratuityPct: number;
  taxes: number;
  total: number;
  depositAmount: number;
  distanceMiles: number;
  durationMinutes: number;
}
export interface VehicleQuote {
  vehicle: {
    id: string;
    slug: string;
    name: string;
    vehicleClass: string;
    description: string;
    imageUrl: string;
    gallery: string[];
    passengers: number;
    luggage: number;
    amenities: string[];
    minHours: number;
    fitsRequest: boolean;
  };
  breakdown: Breakdown;
}

export interface Party {
  passengers: number;
  luggage: number;
}

/** One line under each trip type's tab. */
export const TRIP_TYPE_HINTS: Record<BookingType, string> = {
  ONE_WAY: "One ride, from your pickup straight to your drop-off.",
  ROUND_TRIP: "We take you there, then pick you up for the return at the time you choose.",
  HOURLY: "Your chauffeur stays with you for the hours you book, wherever the day takes you.",
  AIRPORT_TRANSFER: "A ride to or from the airport, with your flight details for your chauffeur.",
};

/** Why a vehicle can't carry the party, or null if it can. Matches the server's fitsRequest. */
export function capacityShortfall(capacity: Party, party: Party): string | null {
  if (capacity.passengers < party.passengers)
    return capacity.passengers === 1
      ? "Seats 1 passenger"
      : `Seats up to ${capacity.passengers} passengers`;
  if (capacity.luggage < party.luggage)
    return capacity.luggage === 1 ? "Fits 1 bag" : `Fits up to ${capacity.luggage} bags`;
  return null;
}

export interface VehicleGroupCard {
  category: string;
  label: string;
  /** The vehicles in the class, as example models. */
  description: string;
  imageUrl: string;
  gallery: string[];
  passengersMin: number;
  passengersMax: number;
  luggageMin: number;
  luggageMax: number;
  fits: boolean;
  /** Why no vehicle in the class fits the party. */
  shortfall: string | null;
  /** The ride price alone; the tip is added once chosen. */
  price: number;
  /** The vehicle that actually gets booked. */
  representativeId: string;
  memberIds: string[];
}

/**
 * Standard vehicles grouped one card per class (Premium Sedan, Premium SUV,
 * First Class, Sprinter Van). Each card books the cheapest vehicle in its
 * class that fits the party, judged here so a counter change shows at once.
 */
export function groupStandardQuotes(quotes: VehicleQuote[], party: Party): VehicleGroupCard[] {
  const byCategory = new Map<string, VehicleQuote[]>();
  for (const q of quotes) {
    const category = CHAUFFEUR_CATEGORY_BY_SLUG[q.vehicle.slug] ?? q.vehicle.vehicleClass;
    byCategory.set(category, [...(byCategory.get(category) ?? []), q]);
  }
  const order = (category: string) => {
    const i = CHAUFFEUR_CATEGORY_ORDER.indexOf(category);
    return i === -1 ? CHAUFFEUR_CATEGORY_ORDER.length : i;
  };
  return [...byCategory.entries()]
    .map(([category, members]) => {
      const fitting = members.filter((m) => !capacityShortfall(m.vehicle, party));
      const pool = fitting.length ? fitting : members;
      const rep = pool.reduce((a, b) => (a.breakdown.total <= b.breakdown.total ? a : b));
      const passengers = members.map((m) => m.vehicle.passengers);
      const luggage = members.map((m) => m.vehicle.luggage);
      const roomiest = {
        passengers: Math.max(...passengers),
        luggage: Math.max(...luggage),
      };
      return {
        category,
        label: CHAUFFEUR_CATEGORY_LABELS[category] ?? category,
        description: `${members.map((m) => m.vehicle.name).join(", ")}, or similar`,
        imageUrl: rep.vehicle.imageUrl,
        gallery: rep.vehicle.gallery?.length ? rep.vehicle.gallery : [rep.vehicle.imageUrl],
        passengersMin: Math.min(...passengers),
        passengersMax: roomiest.passengers,
        luggageMin: Math.min(...luggage),
        luggageMax: roomiest.luggage,
        fits: fitting.length > 0,
        shortfall: fitting.length ? null : capacityShortfall(roomiest, party),
        price: round2(rep.breakdown.total - rep.breakdown.gratuity),
        representativeId: rep.vehicle.id,
        memberIds: members.map((m) => m.vehicle.id),
      };
    })
    .sort((a, b) => order(a.category) - order(b.category));
}

export type BookingStep = 1 | 2;

/** Checkout only shows for a trip that exists; anything else plans the trip. */
export function bookingStep(param: string | null, { hasTrip }: { hasTrip: boolean }): BookingStep {
  return param === "2" && hasTrip ? 2 : 1;
}

/** The same URL at another step. The trip's own params are left alone. */
export function stepParams(params: URLSearchParams, step: BookingStep): URLSearchParams {
  const next = new URLSearchParams(params.toString());
  if (step === 2) next.set("step", "2");
  else next.delete("step");
  return next;
}

/** Why Continue can't go to checkout yet, or null when it can. */
export function continueBlocker(s: {
  /** From missingTripDetail / tripTimeError / an unpicked place. */
  tripProblem: string | null;
  /** The prices shown are for the trip on screen. */
  tripUpToDate: boolean;
  loading: boolean;
  quoteFailed: boolean;
  /** A vehicle is selected and carries the party. */
  selectedFits: boolean;
}): string | null {
  if (s.tripProblem) return s.tripProblem;
  if (!s.tripUpToDate || s.loading) return "Updating prices for your trip…";
  if (s.quoteFailed) return "We couldn't price this trip. Please check it or try again.";
  if (!s.selectedFits) return "Choose a vehicle that fits your party.";
  return null;
}

/** "12.4 mi · 25 min", "48 mi · 1 h 5 min" */
export function formatRoute(distanceMiles: number, durationMinutes: number): string {
  const h = Math.floor(durationMinutes / 60);
  const m = Math.round(durationMinutes % 60);
  const time = h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
  return `${distanceMiles} mi · ${time}`;
}
