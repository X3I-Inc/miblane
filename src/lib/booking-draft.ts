/**
 * Shared booking-draft shape used by the hero widget and the /book flow.
 * Serialized to URL search params so quotes are shareable & refresh-safe.
 */

import { WALL_TIME } from "./trip-time";

export type BookingType =
  | "ONE_WAY"
  | "ROUND_TRIP"
  | "HOURLY"
  | "AIRPORT_TRANSFER";

/** Which slice of the fleet to quote — the standard chauffeur fleet
 * (sedans/SUVs/sprinters) or the charter bus lineup (mini/mid/large/full
 * size). Selected via the hero pills, filters the /book vehicle list. */
export type VehicleGroup = "STANDARD" | "BUS";

export interface BookingDraft {
  type: BookingType;
  vehicleGroup: VehicleGroup;
  /** Only what the box shows. The server takes each place from its ID. */
  pickupAddress: string;
  pickupPlaceId?: string;
  pickupPin?: { lat: number; lng: number };
  dropoffAddress: string;
  dropoffPlaceId?: string;
  dropoffPin?: { lat: number; lng: number };
  /** Suggestions weren't working, so a place without an ID was typed. */
  typedPlaces: boolean;
  /** Clock times where they happen ("2026-12-15T15:00"), with no timezone. */
  pickupAt: string;
  returnAt: string;
  hours: number;
  passengers: number;
  luggage: number;
  flightNumber: string;
  airline: string;
  terminal: string;
  meetAndGreet: boolean;
  eventId: string;
}

export function emptyDraft(): BookingDraft {
  return {
    type: "ONE_WAY",
    vehicleGroup: "STANDARD",
    pickupAddress: "",
    dropoffAddress: "",
    typedPlaces: false,
    pickupAt: "",
    returnAt: "",
    hours: 3,
    passengers: 1,
    luggage: 0,
    flightNumber: "",
    airline: "",
    terminal: "",
    meetAndGreet: false,
    eventId: "",
  };
}

export function draftToParams(d: BookingDraft): URLSearchParams {
  const p = new URLSearchParams();
  p.set("type", d.type);
  if (d.vehicleGroup !== "STANDARD") p.set("grp", d.vehicleGroup);
  p.set("pickup", d.pickupAddress);
  if (d.pickupPlaceId) p.set("ppid", d.pickupPlaceId);
  if (d.pickupPin) p.set("ppin", `${d.pickupPin.lat},${d.pickupPin.lng}`);
  if (d.dropoffAddress) p.set("dropoff", d.dropoffAddress);
  if (d.dropoffPlaceId) p.set("dpid", d.dropoffPlaceId);
  if (d.dropoffPin) p.set("dpin", `${d.dropoffPin.lat},${d.dropoffPin.lng}`);
  if (d.typedPlaces) p.set("typed", "1");
  if (d.pickupAt) p.set("at", d.pickupAt);
  if (d.returnAt) p.set("ret", d.returnAt);
  p.set("hours", String(d.hours));
  p.set("pax", String(d.passengers));
  p.set("lug", String(d.luggage));
  if (d.flightNumber) p.set("flight", d.flightNumber);
  if (d.airline) p.set("airline", d.airline);
  if (d.terminal) p.set("terminal", d.terminal);
  if (d.meetAndGreet) p.set("mg", "1");
  if (d.eventId) p.set("event", d.eventId);
  return p;
}

export function paramsToDraft(sp: URLSearchParams): BookingDraft {
  const num = (k: string, fallback: number) => {
    const v = sp.get(k);
    const n = v == null ? NaN : Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  // Older links hold instants in the customer's zone; those must be picked again.
  const wall = (k: string) => {
    const v = sp.get(k) ?? "";
    return WALL_TIME.test(v) ? v : "";
  };
  const pin = (k: string) => {
    const [lat, lng, extra] = (sp.get(k) ?? "").split(",").map(Number);
    const valid = Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && extra === undefined;
    return valid ? { lat, lng } : undefined;
  };
  const type = (sp.get("type") as BookingType) || "ONE_WAY";
  const vehicleGroup: VehicleGroup = sp.get("grp") === "BUS" ? "BUS" : "STANDARD";
  return {
    type,
    vehicleGroup,
    pickupAddress: sp.get("pickup") || "",
    pickupPlaceId: sp.get("ppid") || undefined,
    pickupPin: pin("ppin"),
    dropoffAddress: sp.get("dropoff") || "",
    dropoffPlaceId: sp.get("dpid") || undefined,
    dropoffPin: pin("dpin"),
    typedPlaces: sp.get("typed") === "1",
    pickupAt: wall("at"),
    returnAt: wall("ret"),
    hours: num("hours", 3),
    passengers: num("pax", 1),
    luggage: num("lug", 0),
    flightNumber: sp.get("flight") || "",
    airline: sp.get("airline") || "",
    terminal: sp.get("terminal") || "",
    meetAndGreet: sp.get("mg") === "1",
    eventId: sp.get("event") || "",
  };
}
