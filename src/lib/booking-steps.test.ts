import { describe, expect, it } from "vitest";
import {
  bookingStep,
  capacityShortfall,
  continueBlocker,
  formatRoute,
  groupStandardQuotes,
  stepParams,
  TRIP_TYPE_HINTS,
  type VehicleQuote,
} from "./booking-steps";

function quote(
  id: string,
  slug: string,
  passengers: number,
  luggage: number,
  total: number,
  gratuity = 0,
): VehicleQuote {
  return {
    vehicle: {
      id,
      slug,
      name: id,
      vehicleClass: "SUV",
      description: "",
      imageUrl: `/${id}.jpg`,
      gallery: [],
      passengers,
      luggage,
      amenities: [],
      minHours: 3,
      fitsRequest: true,
    },
    breakdown: {
      lineItems: [],
      subtotal: total - gratuity,
      gratuity,
      gratuityPct: 0,
      taxes: 0,
      total,
      depositAmount: 0,
      distanceMiles: 10,
      durationMinutes: 20,
    },
  };
}

const QUOTES = [
  quote("sprinter", "mercedes-sprinter", 12, 12, 400),
  quote("escalade", "cadillac-escalade", 6, 6, 260, 40),
  quote("s-class", "mercedes-s-class", 3, 3, 230, 30),
  quote("suburban", "chevrolet-suburban", 6, 6, 180),
];

describe("groupStandardQuotes", () => {
  it("groups by class in the fixed display order", () => {
    const groups = groupStandardQuotes(QUOTES, { passengers: 1, luggage: 0 });
    expect(groups.map((g) => g.label)).toEqual(["Premium SUV", "First Class", "Sprinter Van"]);
  });

  it("books the cheapest fitting vehicle and prices it without the tip", () => {
    const first = groupStandardQuotes(QUOTES, { passengers: 2, luggage: 2 })[1];
    expect(first.representativeId).toBe("s-class");
    expect(first.price).toBe(200);
    expect(first.description).toBe("escalade, s-class, or similar");
    expect(first.passengersMax).toBe(6);
  });

  it("falls back to a vehicle that fits when the cheapest one doesn't", () => {
    const first = groupStandardQuotes(QUOTES, { passengers: 5, luggage: 2 })[1];
    expect(first.representativeId).toBe("escalade");
    expect(first.price).toBe(220);
    expect(first.fits).toBe(true);
  });

  it("flags a class that can't carry the party", () => {
    const groups = groupStandardQuotes(QUOTES, { passengers: 7, luggage: 0 });
    expect(groups.map((g) => g.fits)).toEqual([false, false, true]);
    expect(groups[0].shortfall).toBe("Seats up to 6 passengers");
  });
});

describe("capacityShortfall", () => {
  it("is null when the vehicle fits", () => {
    expect(capacityShortfall({ passengers: 6, luggage: 6 }, { passengers: 6, luggage: 6 })).toBeNull();
  });
  it("names the first limit exceeded", () => {
    expect(capacityShortfall({ passengers: 3, luggage: 3 }, { passengers: 4, luggage: 5 })).toBe(
      "Seats up to 3 passengers",
    );
    expect(capacityShortfall({ passengers: 3, luggage: 3 }, { passengers: 2, luggage: 5 })).toBe(
      "Fits up to 3 bags",
    );
    expect(capacityShortfall({ passengers: 1, luggage: 1 }, { passengers: 2, luggage: 0 })).toBe(
      "Seats 1 passenger",
    );
  });
});

describe("bookingStep / stepParams", () => {
  it("only shows checkout when asked for and a trip exists", () => {
    expect(bookingStep("2", { hasTrip: true })).toBe(2);
    expect(bookingStep("2", { hasTrip: false })).toBe(1);
    expect(bookingStep(null, { hasTrip: true })).toBe(1);
    expect(bookingStep("7", { hasTrip: true })).toBe(1);
  });
  it("adds or drops the step without touching the trip", () => {
    const params = new URLSearchParams("type=ONE_WAY&pickup=SFO&pax=2");
    expect(stepParams(params, 2).toString()).toBe("type=ONE_WAY&pickup=SFO&pax=2&step=2");
    expect(stepParams(new URLSearchParams("pickup=SFO&step=2"), 1).toString()).toBe("pickup=SFO");
    expect(params.has("step")).toBe(false);
  });
});

describe("continueBlocker", () => {
  const ok = {
    tripProblem: null,
    tripUpToDate: true,
    loading: false,
    quoteFailed: false,
    selectedFits: true,
  };
  it("lets a priced, fitting selection continue", () => {
    expect(continueBlocker(ok)).toBeNull();
  });
  it("explains what's still needed, trip first", () => {
    expect(continueBlocker({ ...ok, tripProblem: "Please enter a pickup location.", selectedFits: false })).toBe(
      "Please enter a pickup location.",
    );
    expect(continueBlocker({ ...ok, tripUpToDate: false })).toBe("Updating prices for your trip…");
    expect(continueBlocker({ ...ok, loading: true })).toBe("Updating prices for your trip…");
    expect(continueBlocker({ ...ok, quoteFailed: true })).toBe(
      "We couldn't price this trip. Please check it or try again.",
    );
    expect(continueBlocker({ ...ok, selectedFits: false })).toBe(
      "Choose a vehicle that fits your party.",
    );
  });
});

describe("formatRoute", () => {
  it("shows miles and minutes, with hours past the hour", () => {
    expect(formatRoute(12.4, 25)).toBe("12.4 mi · 25 min");
    expect(formatRoute(48, 65)).toBe("48 mi · 1 h 5 min");
    expect(formatRoute(90, 120)).toBe("90 mi · 2 h");
  });
});

describe("TRIP_TYPE_HINTS", () => {
  it("explains every bookable type in one line", () => {
    for (const hint of Object.values(TRIP_TYPE_HINTS)) {
      expect(hint).toMatch(/^[^\n]{10,110}$/);
    }
  });
});
