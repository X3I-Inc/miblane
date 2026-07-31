/**
 * Shared booking-draft shape used by the hero widget and the /book flow.
 * Serialized to URL search params so quotes are shareable & refresh-safe.
 */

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
  pickupAddress: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffAddress: string;
  dropoffLat?: number;
  dropoffLng?: number;
  pickupAt: string; // ISO or datetime-local string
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
  if (d.pickupLat != null) p.set("plat", String(d.pickupLat));
  if (d.pickupLng != null) p.set("plng", String(d.pickupLng));
  if (d.dropoffAddress) p.set("dropoff", d.dropoffAddress);
  if (d.dropoffLat != null) p.set("dlat", String(d.dropoffLat));
  if (d.dropoffLng != null) p.set("dlng", String(d.dropoffLng));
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
  const type = (sp.get("type") as BookingType) || "ONE_WAY";
  const vehicleGroup: VehicleGroup = sp.get("grp") === "BUS" ? "BUS" : "STANDARD";
  return {
    type,
    vehicleGroup,
    pickupAddress: sp.get("pickup") || "",
    pickupLat: sp.get("plat") ? Number(sp.get("plat")) : undefined,
    pickupLng: sp.get("plng") ? Number(sp.get("plng")) : undefined,
    dropoffAddress: sp.get("dropoff") || "",
    dropoffLat: sp.get("dlat") ? Number(sp.get("dlat")) : undefined,
    dropoffLng: sp.get("dlng") ? Number(sp.get("dlng")) : undefined,
    pickupAt: sp.get("at") || "",
    returnAt: sp.get("ret") || "",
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
