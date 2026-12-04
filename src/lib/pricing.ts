/**
 * MiB Lane dynamic pricing engine.
 *
 * Pure functions — no DB/network. The caller loads Vehicle + PricingRule
 * rows and passes plain numbers in. This keeps pricing deterministic,
 * unit-testable, and identical between quote preview and final charge.
 */

import { SF_TIME_ZONE, round2 } from "./utils";
import { isTimeZone } from "./trip-time";

export type PricingRuleType =
  | "BASE_FARE"
  | "PER_MILE"
  | "PER_MINUTE"
  | "HOURLY_RATE"
  | "AIRPORT_FEE"
  | "EVENT_SURCHARGE"
  | "PEAK_HOUR_MULTIPLIER"
  | "VEHICLE_MULTIPLIER"
  | "MEET_AND_GREET"
  | "LUGGAGE_ASSISTANCE"
  | "CHILD_SEAT"
  | "GRATUITY_PCT"
  | "TAX_PCT"
  | "MINIMUM_FARE";

export interface PricingRuleInput {
  type: PricingRuleType;
  label: string;
  value: number;
  vehicleClass?: string | null;
  peakStartMin?: number | null;
  peakEndMin?: number | null;
  daysOfWeek?: number[];
  priority?: number;
  isActive?: boolean;
}

export interface VehiclePricingInput {
  vehicleClass: string;
  baseFare: number;
  perMile: number;
  perMinute: number;
  hourlyRate: number;
  minHours: number;
  classMultiplier: number;
}

export interface QuoteInput {
  bookingType: "ONE_WAY" | "ROUND_TRIP" | "HOURLY" | "AIRPORT_TRANSFER";
  vehicle: VehiclePricingInput;
  distanceMeters?: number;
  durationSeconds?: number;
  pickupAt: Date;
  /** The pickup's IANA zone. Peak windows are read on its clock; San Francisco's when unknown. */
  timeZone?: string;
  hours?: number;
  isAirport?: boolean;
  meetAndGreet?: boolean;
  luggageAssistance?: boolean;
  travelingWithChild?: boolean;
  eventSurcharge?: number;
  /** Customer-selected gratuity percent (e.g. 0.18). Overrides default rule. */
  gratuityPct?: number;
}

export interface LineItem {
  key: string;
  label: string;
  amount: number;
  meta?: string;
}

export interface QuoteBreakdown {
  lineItems: LineItem[];
  subtotal: number;
  gratuity: number;
  gratuityPct: number;
  taxes: number;
  taxPct: number;
  total: number;
  depositAmount: number;
  currency: string;
  distanceMiles: number;
  durationMinutes: number;
}

const METERS_PER_MILE = 1609.344;

/** Default fallbacks if a rule type is absent from the DB. */
const DEFAULTS = {
  taxPct: 0.0, // ground transport in CA is generally not sales-taxed; admin can add
  gratuityPct: 0.2,
  depositPct: 0.25,
  minimumFare: 95,
};

function findRule(
  rules: PricingRuleInput[],
  type: PricingRuleType,
  vehicleClass?: string,
): PricingRuleInput | undefined {
  const candidates = rules
    .filter((r) => r.isActive !== false && r.type === type)
    .filter((r) => !r.vehicleClass || r.vehicleClass === vehicleClass)
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  // Prefer vehicle-specific match, then global
  return (
    candidates.find((r) => r.vehicleClass === vehicleClass) ?? candidates[0]
  );
}

// Peak windows are wall-clock times at the pickup (7 AM rush hour in Miami is
// 7 AM there), whatever zone the server runs in.
const clocks = new Map<string, Intl.DateTimeFormat>();
function clockIn(zone: string): Intl.DateTimeFormat {
  let clock = clocks.get(zone);
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    clocks.set(zone, clock);
  }
  return clock;
}
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isPeak(rule: PricingRuleInput, at: Date, zone: string): boolean {
  if (rule.peakStartMin == null || rule.peakEndMin == null) return false;
  const parts = clockIn(zone).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const day = WEEKDAYS.indexOf(part("weekday"));
  if (rule.daysOfWeek && rule.daysOfWeek.length > 0) {
    if (!rule.daysOfWeek.includes(day)) return false;
  }
  const mins = Number(part("hour")) * 60 + Number(part("minute"));
  const { peakStartMin: s, peakEndMin: e } = rule;
  return s <= e ? mins >= s && mins < e : mins >= s || mins < e;
}

/**
 * Compute a full quote. Distance/time components apply to distance-based
 * booking types; HOURLY uses the hourly rate * hours (respecting minHours).
 */
export function calculateQuote(
  input: QuoteInput,
  rules: PricingRuleInput[],
): QuoteBreakdown {
  const { vehicle } = input;
  const cls = vehicle.vehicleClass;
  const lineItems: LineItem[] = [];

  const distanceMiles = round2((input.distanceMeters ?? 0) / METERS_PER_MILE);
  const durationMinutes = Math.round((input.durationSeconds ?? 0) / 60);

  // Vehicle class multiplier (rule overrides vehicle field if present)
  const multRule = findRule(rules, "VEHICLE_MULTIPLIER", cls);
  const classMultiplier = multRule?.value ?? vehicle.classMultiplier ?? 1;

  let subtotal = 0;

  if (input.bookingType === "HOURLY") {
    const hours = Math.max(input.hours ?? vehicle.minHours, vehicle.minHours);
    const hourlyRule = findRule(rules, "HOURLY_RATE", cls);
    const rate = hourlyRule?.value ?? vehicle.hourlyRate;
    const amount = round2(rate * hours);
    lineItems.push({
      key: "hourly",
      label: `Hourly service — ${vehicle.vehicleClass}`,
      amount,
      meta: `${hours} hr × ${rate.toFixed(2)}/hr`,
    });
    subtotal += amount;
  } else {
    // Base fare
    const baseRule = findRule(rules, "BASE_FARE", cls);
    const baseFare = round2((baseRule?.value ?? vehicle.baseFare) * classMultiplier);
    lineItems.push({ key: "base", label: "Base fare", amount: baseFare });
    subtotal += baseFare;

    // Distance
    const mileRule = findRule(rules, "PER_MILE", cls);
    const perMile = mileRule?.value ?? vehicle.perMile;
    const distanceCharge = round2(perMile * classMultiplier * distanceMiles);
    if (distanceCharge > 0) {
      lineItems.push({
        key: "distance",
        label: "Distance",
        amount: distanceCharge,
        meta: `${distanceMiles.toFixed(2)} mi × ${(perMile * classMultiplier).toFixed(2)}/mi`,
      });
      subtotal += distanceCharge;
    }

    // Time
    const minRule = findRule(rules, "PER_MINUTE", cls);
    const perMinute = minRule?.value ?? vehicle.perMinute;
    const timeCharge = round2(perMinute * classMultiplier * durationMinutes);
    if (timeCharge > 0) {
      lineItems.push({
        key: "time",
        label: "Estimated drive time",
        amount: timeCharge,
        meta: `${durationMinutes} min × ${(perMinute * classMultiplier).toFixed(2)}/min`,
      });
      subtotal += timeCharge;
    }
  }

  // Round trip doubles the transport legs
  if (input.bookingType === "ROUND_TRIP") {
    lineItems.push({
      key: "return",
      label: "Return leg",
      amount: round2(subtotal),
      meta: "Second leg (equal fare)",
    });
    subtotal = round2(subtotal * 2);
  }

  // Airport fee
  if (input.isAirport) {
    const airportRule = findRule(rules, "AIRPORT_FEE", cls);
    const fee = airportRule?.value ?? 22;
    lineItems.push({ key: "airport", label: "Airport access fee", amount: fee });
    subtotal += fee;
  }

  // Meet & greet
  if (input.meetAndGreet) {
    const mgRule = findRule(rules, "MEET_AND_GREET", cls);
    const fee = mgRule?.value ?? 35;
    lineItems.push({
      key: "meet_greet",
      label: "Meet & greet (in-terminal)",
      amount: fee,
    });
    subtotal += fee;
  }

  // Sold as "Meet & Greet"; the field and rule keep their original name.
  if (input.luggageAssistance) {
    const rule = findRule(rules, "LUGGAGE_ASSISTANCE", cls);
    const fee = rule?.value ?? 40;
    lineItems.push({ key: "luggage_assistance", label: "Meet & Greet", amount: fee });
    subtotal += fee;
  }

  // Child seat (booster/infant seat counts are informational
  // only — don't affect price)
  if (input.travelingWithChild) {
    const rule = findRule(rules, "CHILD_SEAT", cls);
    const fee = rule?.value ?? 40;
    lineItems.push({ key: "child_seat", label: "Child seat", amount: fee });
    subtotal += fee;
  }

  // Event surcharge
  const eventSurcharge = input.eventSurcharge ?? 0;
  if (eventSurcharge > 0) {
    lineItems.push({
      key: "event",
      label: "Event surcharge",
      amount: round2(eventSurcharge),
    });
    subtotal += eventSurcharge;
  }

  // Peak hour multiplier (applied to running subtotal)
  // Match the time first so every window can apply; only one is ever charged.
  const zone = isTimeZone(input.timeZone) ? input.timeZone : SF_TIME_ZONE;
  const activeWindows = rules.filter((r) => isPeak(r, input.pickupAt, zone));
  const peakRule = findRule(activeWindows, "PEAK_HOUR_MULTIPLIER", cls);
  if (peakRule) {
    const extra = round2(subtotal * (peakRule.value - 1));
    if (extra > 0) {
      lineItems.push({
        key: "peak",
        label: peakRule.label || "Peak-hour adjustment",
        amount: extra,
        meta: `×${peakRule.value}`,
      });
      subtotal += extra;
    }
  }

  subtotal = round2(subtotal);

  // Minimum fare
  const minFareRule = findRule(rules, "MINIMUM_FARE", cls);
  const minimumFare = minFareRule?.value ?? DEFAULTS.minimumFare;
  if (subtotal < minimumFare) {
    const bump = round2(minimumFare - subtotal);
    lineItems.push({
      key: "minimum",
      label: "Minimum fare adjustment",
      amount: bump,
    });
    subtotal = minimumFare;
  }

  // Gratuity
  const gratuityRule = findRule(rules, "GRATUITY_PCT", cls);
  const gratuityPct =
    input.gratuityPct ?? gratuityRule?.value ?? DEFAULTS.gratuityPct;
  const gratuity = round2(subtotal * gratuityPct);

  // Taxes
  const taxRule = findRule(rules, "TAX_PCT", cls);
  const taxPct = taxRule?.value ?? DEFAULTS.taxPct;
  const taxes = round2((subtotal + gratuity) * taxPct);

  const total = round2(subtotal + gratuity + taxes);
  const depositAmount = round2(total * DEFAULTS.depositPct);

  return {
    lineItems,
    subtotal,
    gratuity,
    gratuityPct,
    taxes,
    taxPct,
    total,
    depositAmount,
    currency: "usd",
    distanceMiles,
    durationMinutes,
  };
}
