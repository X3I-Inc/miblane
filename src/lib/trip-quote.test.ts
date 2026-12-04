import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TripPlace } from "./places";

vi.mock("server-only", () => ({}));

const miami: TripPlace = {
  placeId: "miami",
  address: "1 Ocean Dr, Miami Beach, FL 33139",
  location: { lat: 25.77, lng: -80.13 },
  timeZone: "America/New_York",
  isAirport: false,
  checks: [],
};
const mia: TripPlace = {
  placeId: "mia",
  address: "Miami International Airport, 2100 NW 42nd Ave, Miami, FL 33142",
  location: { lat: 25.795, lng: -80.29 },
  timeZone: "America/New_York",
  isAirport: true,
  checks: [],
};

vi.mock("./places", () => ({
  resolvePlace: vi.fn(async ({ placeId }: { placeId: string }) => (placeId === "mia" ? mia : miami)),
}));
vi.mock("./maps", () => ({
  getRoute: vi.fn(async () => ({ distanceMeters: 16000, durationSeconds: 1500, source: "google" })),
}));
vi.mock("./prisma", () => ({
  prisma: {
    event: { findUnique: vi.fn(async () => null) },
    pricingRule: {
      findMany: vi.fn(async () => [
        // 7:00 to 9:00 rush hour on the pickup's clock.
        { type: "PEAK_HOUR_MULTIPLIER", label: "Rush hour", value: 1.5, vehicleClass: null, peakStartMin: 420, peakEndMin: 540, daysOfWeek: [], priority: 0, isActive: true },
      ]),
    },
    vehicle: {
      findMany: vi.fn(async () => [
        {
          id: "v1", slug: "mercedes-s-class", name: "S-Class", vehicleClass: "SEDAN", description: "",
          imageUrl: "", gallery: [], passengers: 3, luggage: 3, amenities: [], minHours: 3,
          baseFare: 100, perMile: 0, perMinute: 0, hourlyRate: 100, classMultiplier: 1, isActive: true,
        },
      ]),
    },
  },
}));

import { createTripQuote } from "./trip-quote";
import { generateFleetQuotes } from "./quote";

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", "test-secret-for-signing-only");
  vi.useFakeTimers({ now: new Date("2027-03-01T12:00:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const request = (pickupAt: string) => ({
  bookingType: "ONE_WAY" as const,
  vehicleGroup: "STANDARD" as const,
  pickup: { placeId: "miami", text: "1 Ocean Dr" },
  dropoff: { placeId: "mia", text: "MIA" },
  pickupAt,
});

describe("a Miami trip", () => {
  it("is quoted, not rejected for being outside the Bay Area", async () => {
    const { trip, token } = await createTripQuote(request("2027-03-10T15:00"));
    expect(token).toBeTruthy();
    expect(trip.isAirport).toBe(true);
    expect(trip.routeSource).toBe("google");
    const quotes = await generateFleetQuotes(trip, { passengers: 1, luggage: 0 });
    expect(quotes[0].breakdown.total).toBeGreaterThan(0);
  });

  it("reads the pickup time on Miami's clock", async () => {
    const { trip } = await createTripQuote(request("2027-03-10T15:00"));
    // 3 PM Eastern Standard Time.
    expect(trip.pickupAt).toBe("2027-03-10T20:00:00.000Z");
  });

  it("prices rush hour on Miami's clock", async () => {
    const rush = await createTripQuote(request("2027-03-10T08:00"));
    const late = await createTripQuote(request("2027-03-10T11:00"));
    const [rushQuote] = await generateFleetQuotes(rush.trip, { passengers: 1, luggage: 0 });
    const [lateQuote] = await generateFleetQuotes(late.trip, { passengers: 1, luggage: 0 });
    expect(rushQuote.breakdown.lineItems.some((i) => i.key === "peak")).toBe(true);
    expect(lateQuote.breakdown.lineItems.some((i) => i.key === "peak")).toBe(false);
  });
});
