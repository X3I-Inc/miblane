import "server-only";
import { prisma } from "./prisma";
import { getRoute } from "./maps";
import { PublicError } from "./errors";
import { calculateQuote, type PricingRuleInput, type QuoteBreakdown } from "./pricing";
import { toNumber } from "./utils";
import { isAirportPlace, BUS_VEHICLE_CLASSES } from "./constants";

export interface QuoteServiceInput {
  bookingType: "ONE_WAY" | "ROUND_TRIP" | "HOURLY" | "AIRPORT_TRANSFER";
  vehicleId: string;
  pickup: { address: string; lat?: number; lng?: number };
  dropoff?: { address: string; lat?: number; lng?: number };
  pickupAt: Date;
  hours?: number;
  isRoundTrip?: boolean;
  meetAndGreet?: boolean;
  luggageAssistance?: boolean;
  travelingWithChild?: boolean;
  eventId?: string;
  gratuityPct?: number;
}

export interface QuoteServiceResult {
  breakdown: QuoteBreakdown;
  distanceMeters: number;
  durationSeconds: number;
  routeSource: "google" | "estimate" | "none";
  /** Staff-only warning about how the route was priced. */
  priceReview?: string;
  vehicle: {
    id: string;
    name: string;
    vehicleClass: string;
    passengers: number;
    luggage: number;
  };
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

export interface FleetQuoteInput {
  bookingType: "ONE_WAY" | "ROUND_TRIP" | "HOURLY" | "AIRPORT_TRANSFER";
  pickup: { address: string; lat?: number; lng?: number };
  dropoff?: { address: string; lat?: number; lng?: number };
  pickupAt: Date;
  hours?: number;
  passengers?: number;
  luggage?: number;
  meetAndGreet?: boolean;
  luggageAssistance?: boolean;
  travelingWithChild?: boolean;
  eventId?: string;
  gratuityPct?: number;
  /** STANDARD = chauffeur fleet (default), BUS = charter bus lineup only. */
  vehicleGroup?: "STANDARD" | "BUS";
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

export interface FleetQuoteResult {
  distanceMeters: number;
  durationSeconds: number;
  distanceMiles: number;
  durationMinutes: number;
  routeSource: "google" | "estimate" | "none";
  isAirport: boolean;
  eventSurcharge: number;
  quotes: FleetVehicleQuote[];
}

/** Quote every active vehicle for one trip (route resolved once). */
export async function generateFleetQuotes(
  input: FleetQuoteInput,
): Promise<FleetQuoteResult> {
  const wantsBuses = input.vehicleGroup === "BUS";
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

  let distanceMeters = 0;
  let durationSeconds = 0;
  let routeSource: FleetQuoteResult["routeSource"] = "none";

  // Charter bus is a request-a-quote flow — no fixed price is ever shown,
  // so there's no reason to pay for a Google Directions lookup here.
  const needsRoute =
    !wantsBuses && input.bookingType !== "HOURLY" && !!input.dropoff?.address;
  if (needsRoute && input.dropoff) {
    const route = await getRoute(input.pickup, input.dropoff);
    distanceMeters = route.distanceMeters;
    durationSeconds = route.durationSeconds;
    routeSource = route.source;
  }

  const isAirport =
    input.bookingType === "AIRPORT_TRANSFER" ||
    !!isAirportPlace(input.pickup.address) ||
    (!!input.dropoff && !!isAirportPlace(input.dropoff.address));

  let eventSurcharge = 0;
  if (input.eventId) {
    const event = await prisma.event.findUnique({ where: { id: input.eventId } });
    if (event && event.status === "PUBLISHED")
      eventSurcharge = toNumber(event.surcharge);
  }

  const pax = input.passengers ?? 1;
  const lug = input.luggage ?? 0;

  const quotes: FleetVehicleQuote[] = vehicles.map((vehicle) => {
    const breakdown = calculateQuote(
      {
        bookingType: input.bookingType,
        vehicle: {
          vehicleClass: vehicle.vehicleClass,
          baseFare: toNumber(vehicle.baseFare),
          perMile: toNumber(vehicle.perMile),
          perMinute: toNumber(vehicle.perMinute),
          hourlyRate: toNumber(vehicle.hourlyRate),
          minHours: vehicle.minHours,
          classMultiplier: toNumber(vehicle.classMultiplier),
        },
        distanceMeters,
        durationSeconds,
        pickupAt: input.pickupAt,
        hours: input.hours,
        isAirport,
        meetAndGreet: input.meetAndGreet,
        luggageAssistance: input.luggageAssistance,
        travelingWithChild: input.travelingWithChild,
        eventSurcharge,
        gratuityPct: input.gratuityPct,
      },
      rules,
    );
    return {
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
        fitsRequest: vehicle.passengers >= pax && vehicle.luggage >= lug,
      },
      breakdown,
    };
  });

  return {
    distanceMeters,
    durationSeconds,
    distanceMiles: Math.round((distanceMeters / 1609.344) * 10) / 10,
    durationMinutes: Math.round(durationSeconds / 60),
    routeSource,
    isAirport,
    eventSurcharge,
    quotes,
  };
}

export async function generateQuote(
  input: QuoteServiceInput,
): Promise<QuoteServiceResult> {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: input.vehicleId },
  });
  if (!vehicle || !vehicle.isActive) {
    throw new PublicError("Selected vehicle is unavailable.");
  }

  const rules = await loadRules();

  let distanceMeters = 0;
  let durationSeconds = 0;
  let routeSource: QuoteServiceResult["routeSource"] = "none";
  let priceReview: string | undefined;

  const needsRoute = input.bookingType !== "HOURLY" && !!input.dropoff?.address;
  if (needsRoute && input.dropoff) {
    const route = await getRoute(input.pickup, input.dropoff);
    distanceMeters = route.distanceMeters;
    durationSeconds = route.durationSeconds;
    routeSource = route.source;
    priceReview = route.review;
  }

  // Airport detection
  const isAirport =
    input.bookingType === "AIRPORT_TRANSFER" ||
    !!isAirportPlace(input.pickup.address) ||
    (!!input.dropoff && !!isAirportPlace(input.dropoff.address));

  // Event surcharge
  let eventSurcharge = 0;
  if (input.eventId) {
    const event = await prisma.event.findUnique({ where: { id: input.eventId } });
    if (event && event.status === "PUBLISHED") {
      eventSurcharge = toNumber(event.surcharge);
    }
  }

  const breakdown = calculateQuote(
    {
      bookingType: input.bookingType,
      vehicle: {
        vehicleClass: vehicle.vehicleClass,
        baseFare: toNumber(vehicle.baseFare),
        perMile: toNumber(vehicle.perMile),
        perMinute: toNumber(vehicle.perMinute),
        hourlyRate: toNumber(vehicle.hourlyRate),
        minHours: vehicle.minHours,
        classMultiplier: toNumber(vehicle.classMultiplier),
      },
      distanceMeters,
      durationSeconds,
      pickupAt: input.pickupAt,
      hours: input.hours,
      isAirport,
      meetAndGreet: input.meetAndGreet,
      luggageAssistance: input.luggageAssistance,
      travelingWithChild: input.travelingWithChild,
      eventSurcharge,
      gratuityPct: input.gratuityPct,
    },
    rules,
  );

  return {
    breakdown,
    distanceMeters,
    durationSeconds,
    routeSource,
    priceReview,
    vehicle: {
      id: vehicle.id,
      name: vehicle.name,
      vehicleClass: vehicle.vehicleClass,
      passengers: vehicle.passengers,
      luggage: vehicle.luggage,
    },
  };
}
