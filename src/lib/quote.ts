import "server-only";
import { prisma } from "./prisma";
import { PublicError } from "./errors";
import { calculateQuote, type PricingRuleInput, type QuoteBreakdown } from "./pricing";
import { toNumber } from "./utils";
import { BUS_VEHICLE_CLASSES } from "./constants";
import type { TripQuote } from "./trip-quote";
import type { Vehicle } from "@prisma/client";

/** What the customer can change without changing the trip. */
export interface QuoteOptions {
  meetAndGreet?: boolean;
  luggageAssistance?: boolean;
  travelingWithChild?: boolean;
  gratuityPct?: number;
}

async function loadRules(): Promise<PricingRuleInput[]> {
  const rules = await prisma.pricingRule.findMany({ where: { isActive: true } });
  return rules.map((r) => ({
    type: r.type as PricingRuleInput["type"],
    label: r.label,
    value: toNumber(r.value),
    vehicleClass: r.vehicleClass ?? null,
    peakStartMin: r.peakStartMin,
    peakEndMin: r.peakEndMin,
    daysOfWeek: r.daysOfWeek,
    priority: r.priority,
    isActive: r.isActive,
  }));
}

/** The one pricing path, so the preview and the charge can't drift apart. */
function priceVehicle(
  trip: TripQuote,
  vehicle: Vehicle,
  options: QuoteOptions,
  rules: PricingRuleInput[],
): QuoteBreakdown {
  return calculateQuote(
    {
      bookingType: trip.bookingType,
      vehicle: {
        vehicleClass: vehicle.vehicleClass,
        baseFare: toNumber(vehicle.baseFare),
        perMile: toNumber(vehicle.perMile),
        perMinute: toNumber(vehicle.perMinute),
        hourlyRate: toNumber(vehicle.hourlyRate),
        minHours: vehicle.minHours,
        classMultiplier: toNumber(vehicle.classMultiplier),
      },
      distanceMeters: trip.distanceMeters,
      durationSeconds: trip.durationSeconds,
      pickupAt: new Date(trip.pickupAt),
      timeZone: trip.pickup.timeZone,
      hours: trip.hours,
      isAirport: trip.isAirport,
      meetAndGreet: options.meetAndGreet,
      luggageAssistance: options.luggageAssistance,
      travelingWithChild: options.travelingWithChild,
      eventSurcharge: trip.eventSurcharge,
      gratuityPct: options.gratuityPct,
    },
    rules,
  );
}

export interface FleetVehicleQuote {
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
  breakdown: QuoteBreakdown;
}

/** Price every active vehicle for a quoted trip, without any Maps lookups. */
export async function generateFleetQuotes(
  trip: TripQuote,
  options: QuoteOptions & { passengers: number; luggage: number },
): Promise<FleetVehicleQuote[]> {
  const wantsBuses = trip.vehicleGroup === "BUS";
  const [vehicles, rules] = await Promise.all([
    prisma.vehicle.findMany({
      where: {
        isActive: true,
        vehicleClass: wantsBuses
          ? { in: [...BUS_VEHICLE_CLASSES] }
          : { notIn: [...BUS_VEHICLE_CLASSES] },
      },
      orderBy: { sortOrder: "asc" },
    }),
    loadRules(),
  ]);
  if (vehicles.length === 0) {
    throw new PublicError(
      wantsBuses
        ? "No charter buses are configured."
        : "No vehicles are configured.",
    );
  }

  return vehicles.map((vehicle) => ({
    vehicle: {
      id: vehicle.id,
      slug: vehicle.slug,
      name: vehicle.name,
      vehicleClass: vehicle.vehicleClass,
      description: vehicle.description,
      imageUrl: vehicle.imageUrl,
      gallery: vehicle.gallery,
      passengers: vehicle.passengers,
      luggage: vehicle.luggage,
      amenities: vehicle.amenities,
      minHours: vehicle.minHours,
      fitsRequest:
        vehicle.passengers >= options.passengers && vehicle.luggage >= options.luggage,
    },
    breakdown: priceVehicle(trip, vehicle, options, rules),
  }));
}

/** Price one vehicle for a quoted trip. */
export async function generateQuote(
  trip: TripQuote,
  vehicleId: string,
  options: QuoteOptions,
): Promise<{ vehicle: Vehicle; breakdown: QuoteBreakdown }> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle || !vehicle.isActive) {
    throw new PublicError("Selected vehicle is unavailable.");
  }

  const isBus = (BUS_VEHICLE_CLASSES as readonly string[]).includes(vehicle.vehicleClass);
  // Bus quotes carry no route, so one mustn't price a car (or the reverse).
  if (isBus !== (trip.vehicleGroup === "BUS")) {
    throw new PublicError(
      isBus
        ? "Charter buses are booked by quote — please send a quote request instead."
        : "This quote is for a charter bus. Please search again to book this vehicle.",
    );
  }

  return { vehicle, breakdown: priceVehicle(trip, vehicle, options, await loadRules()) };
}
