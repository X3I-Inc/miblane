import { describe, expect, it } from "vitest";
import { calculateQuote, type PricingRuleInput, type QuoteInput } from "./pricing";
import { fromWallTime } from "./trip-time";

const vehicle: QuoteInput["vehicle"] = {
  vehicleClass: "SEDAN",
  baseFare: 100,
  perMile: 0,
  perMinute: 0,
  hourlyRate: 100,
  minHours: 3,
  classMultiplier: 1,
};

// Weekday morning rush, 7:00 to 9:00.
const rules: PricingRuleInput[] = [
  { type: "PEAK_HOUR_MULTIPLIER", label: "Rush hour", value: 1.5, peakStartMin: 420, peakEndMin: 540 },
];

function quote(wall: string, timeZone?: string) {
  return calculateQuote(
    { bookingType: "ONE_WAY", vehicle, pickupAt: fromWallTime(wall, timeZone)!, timeZone },
    rules,
  );
}

describe("peak hours use the pickup's own clock", () => {
  it("charges rush hour for 8 AM in Miami", () => {
    const q = quote("2027-03-10T08:00", "America/New_York");
    expect(q.lineItems.some((i) => i.key === "peak")).toBe(true);
  });

  it("doesn't charge it for 11 AM in Miami, which is 8 AM in San Francisco", () => {
    const q = quote("2027-03-10T11:00", "America/New_York");
    expect(q.lineItems.some((i) => i.key === "peak")).toBe(false);
  });

  it("keeps San Francisco time when the zone is unknown", () => {
    expect(quote("2027-03-10T08:00").lineItems.some((i) => i.key === "peak")).toBe(true);
  });

  it("doesn't change the fare itself", () => {
    const miami = quote("2027-03-10T12:00", "America/New_York");
    const sf = quote("2027-03-10T12:00", "America/Los_Angeles");
    expect(miami.total).toBe(sf.total);
  });
});
