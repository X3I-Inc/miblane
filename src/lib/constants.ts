/**
 * MiB Lane booking constants. The Bay Area is home; trips can be booked
 * anywhere in the US (see destinations.ts for the featured cities).
 */

import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js";

/** Bookings must be made at least this many hours before pickup. */
export const MIN_ADVANCE_HOURS = 6;

/** Gratuity: the customer must choose a tip, from the presets or as a custom
 * value. Any tip from 0% (none) up to the maximum is allowed, never negative. */
export const MIN_GRATUITY_PCT = 0;
export const MAX_GRATUITY_PCT = 1;
export const GRATUITY_PRESETS = [0.15, 0.2, 0.25] as const;

/** Vehicle classes that belong to the charter bus lineup — everything
 * else (sedans, SUVs, sprinters) is the standard chauffeur fleet. */
export const BUS_VEHICLE_CLASSES = [
  "MINI_BUS",
  "MID_SIZE_BUS",
  "LARGE_BUS",
  "FULL_SIZE_BUS",
] as const;

export const BUS_CLASS_LABELS: Record<(typeof BUS_VEHICLE_CLASSES)[number], string> = {
  MINI_BUS: "Mini Bus",
  MID_SIZE_BUS: "Mid-Size Bus",
  LARGE_BUS: "Large Bus",
  FULL_SIZE_BUS: "Full-Size Bus",
};

/**
 * Marketing category per standard (non-bus) vehicle — deliberately *not*
 * derived from vehicleClass, because "First Class" bundles the flagship
 * sedan (S-Class) and flagship SUV (Escalade) together, cutting across
 * the SEDAN/SUV class boundary. Keyed by slug so it's explicit which
 * physical vehicle sits in which tier; a vehicle with no entry here
 * falls back to its raw vehicleClass as its own category.
 *
 * "Premium Sedan" currently has no vehicle assigned — there's no second
 * sedan below the S-Class yet — so that card just won't render until
 * one exists. That's expected, not a bug.
 */
export const CHAUFFEUR_CATEGORY_BY_SLUG: Record<string, string> = {
  "mercedes-s-class": "FIRST_CLASS",
  "cadillac-escalade": "FIRST_CLASS",
  "chevrolet-suburban": "PREMIUM_SUV",
  "luxury-suv": "PREMIUM_SUV",
  "mercedes-sprinter": "SPRINTER_VAN",
  "executive-sprinter": "SPRINTER_VAN",
};

export const CHAUFFEUR_CATEGORY_LABELS: Record<string, string> = {
  FIRST_CLASS: "First Class",
  PREMIUM_SUV: "Premium SUV",
  SPRINTER_VAN: "Sprinter Van",
  // Fallbacks for any vehicle not yet in CHAUFFEUR_CATEGORY_BY_SLUG —
  // shows its raw class rather than silently mislabeling it.
  SEDAN: "Premium Sedan",
  SUV: "Premium SUV",
  SPRINTER: "Sprinter Van",
};

/** Fixed display order for the /book class cards — Premium Sedan has no
 * vehicle yet so it simply won't render until one is added. */
export const CHAUFFEUR_CATEGORY_ORDER = ["SEDAN", "PREMIUM_SUV", "FIRST_CLASS", "SPRINTER_VAN"];

/** Customer-facing tier label for a booked vehicle (Premium Sedan, First
 * Class, Mini Bus, ...) rather than the specific car dispatched — the
 * customer booked a tier, and which real vehicle fills it can change.
 * Used everywhere a booking's vehicle is shown back to a customer or
 * admin: confirmation page, invoice, and every transactional email. */
export function getVehicleCategoryLabel(vehicle: { slug: string; vehicleClass: string }): string {
  if (vehicle.vehicleClass in BUS_CLASS_LABELS) {
    return BUS_CLASS_LABELS[vehicle.vehicleClass as keyof typeof BUS_CLASS_LABELS];
  }
  const category = CHAUFFEUR_CATEGORY_BY_SLUG[vehicle.slug] ?? vehicle.vehicleClass;
  return CHAUFFEUR_CATEGORY_LABELS[category] ?? vehicle.vehicleClass;
}

/** The home market. Lookups are deliberately not biased to it any more, so
 * other cities' addresses aren't pushed down (see geo-bias.ts). */
export const SERVICE_AREA_BOUNDS = {
  // Loose bounding box covering the greater Bay Area
  north: 38.6, // Napa/Sonoma
  south: 37.0, // South of San Jose
  east: -121.6, // Livermore/Walnut Creek
  west: -122.8, // Coast / Half Moon Bay
};

export const AIRPORTS = [
  {
    code: "SFO",
    name: "San Francisco International Airport",
    place: "San Francisco International Airport (SFO), San Francisco, CA",
    lat: 37.6213,
    lng: -122.379,
    fee: 22,
    terminals: [
      "Terminal 1 (Harvey Milk)",
      "Terminal 2",
      "Terminal 3",
      "International Terminal A",
      "International Terminal G",
    ],
  },
  {
    code: "OAK",
    name: "Oakland International Airport",
    place: "Oakland International Airport (OAK), Oakland, CA",
    lat: 37.7126,
    lng: -122.2197,
    fee: 18,
    terminals: ["Terminal 1", "Terminal 2"],
  },
  {
    code: "SJC",
    name: "San José Mineta International Airport",
    place: "San Jose International Airport (SJC), San Jose, CA",
    lat: 37.3639,
    lng: -121.9289,
    fee: 18,
    terminals: ["Terminal A", "Terminal B"],
  },
] as const;

/**
 * Major airports of the cities in destinations.ts, for spotting airport trips
 * (the access fee) anywhere in the US. `names` are the names Google gives them;
 * matched whole, so "Miami" or "Airport Blvd" alone isn't an airport. The Bay
 * Area list above keeps its terminals for the booking form's terminal picker.
 */
const OTHER_AIRPORTS = [
  { code: "AUS", name: "Austin-Bergstrom International Airport", city: "Austin", state: "TX", names: ["Austin-Bergstrom International Airport", "Austin Bergstrom Airport"] },
  { code: "ORD", name: "O'Hare International Airport", city: "Chicago", state: "IL", names: ["O'Hare International Airport", "Chicago O'Hare"] },
  { code: "MDW", name: "Chicago Midway International Airport", city: "Chicago", state: "IL", names: ["Chicago Midway International Airport", "Midway International Airport", "Midway Airport"] },
  { code: "DFW", name: "Dallas Fort Worth International Airport", city: "Dallas", state: "TX", names: ["Dallas Fort Worth International Airport", "Dallas/Fort Worth International Airport", "DFW Airport"] },
  { code: "DAL", name: "Dallas Love Field", city: "Dallas", state: "TX", names: ["Dallas Love Field", "Love Field Airport"] },
  { code: "IAH", name: "George Bush Intercontinental Airport", city: "Houston", state: "TX", names: ["George Bush Intercontinental Airport", "Houston Intercontinental Airport"] },
  { code: "HOU", name: "William P. Hobby Airport", city: "Houston", state: "TX", names: ["William P. Hobby Airport", "Hobby Airport"] },
  { code: "LAX", name: "Los Angeles International Airport", city: "Los Angeles", state: "CA", names: ["Los Angeles International Airport"] },
  { code: "BUR", name: "Hollywood Burbank Airport", city: "Burbank", state: "CA", names: ["Hollywood Burbank Airport", "Bob Hope Airport", "Burbank Airport"] },
  { code: "LGB", name: "Long Beach Airport", city: "Long Beach", state: "CA", names: ["Long Beach Airport"] },
  { code: "SNA", name: "John Wayne Airport", city: "Santa Ana", state: "CA", names: ["John Wayne Airport"] },
  { code: "MIA", name: "Miami International Airport", city: "Miami", state: "FL", names: ["Miami International Airport"] },
  { code: "FLL", name: "Fort Lauderdale-Hollywood International Airport", city: "Fort Lauderdale", state: "FL", names: ["Fort Lauderdale-Hollywood International Airport", "Fort Lauderdale Airport"] },
  { code: "MRY", name: "Monterey Regional Airport", city: "Monterey", state: "CA", names: ["Monterey Regional Airport", "Monterey Peninsula Airport"] },
  { code: "STS", name: "Charles M. Schulz–Sonoma County Airport", city: "Santa Rosa", state: "CA", names: ["Sonoma County Airport"] },
  { code: "BNA", name: "Nashville International Airport", city: "Nashville", state: "TN", names: ["Nashville International Airport"] },
  { code: "JFK", name: "John F. Kennedy International Airport", city: "New York", state: "NY", names: ["John F. Kennedy International Airport", "JFK International Airport"] },
  { code: "LGA", name: "LaGuardia Airport", city: "New York", state: "NY", names: ["LaGuardia Airport", "La Guardia Airport"] },
  { code: "EWR", name: "Newark Liberty International Airport", city: "Newark", state: "NJ", names: ["Newark Liberty International Airport", "Newark Airport"] },
  { code: "MCO", name: "Orlando International Airport", city: "Orlando", state: "FL", names: ["Orlando International Airport"] },
  { code: "SFB", name: "Orlando Sanford International Airport", city: "Sanford", state: "FL", names: ["Orlando Sanford International Airport"] },
  { code: "SAT", name: "San Antonio International Airport", city: "San Antonio", state: "TX", names: ["San Antonio International Airport"] },
  { code: "SAN", name: "San Diego International Airport", city: "San Diego", state: "CA", names: ["San Diego International Airport"] },
] as const;

export type AirportCode = (typeof AIRPORTS)[number]["code"] | (typeof OTHER_AIRPORTS)[number]["code"];

/** Every airport we recognize, Bay Area first. `place` is the text a bare code is looked up as. */
export const US_AIRPORTS: { code: AirportCode; name: string; place: string }[] = [
  ...AIRPORTS.map(({ code, name, place }) => ({ code, name, place })),
  ...OTHER_AIRPORTS.map(({ code, name, city, state }) => ({
    code,
    name,
    place: `${name} (${code}), ${city}, ${state}`,
  })),
];

export const SERVICE_CITIES = [
  "San Francisco",
  "Palo Alto",
  "Mountain View",
  "Menlo Park",
  "Atherton",
  "Los Altos",
  "Los Altos Hills",
  "Cupertino",
  "Sunnyvale",
  "San Jose",
  "Fremont",
  "Oakland",
  "Berkeley",
  "Walnut Creek",
  "Pleasanton",
  "Livermore",
  "Napa",
  "Sonoma",
  "Half Moon Bay",
  "Marin County",
  "Sausalito",
] as const;

export const AIRLINES = [
  "United Airlines",
  "American Airlines",
  "Delta Air Lines",
  "Alaska Airlines",
  "Southwest Airlines",
  "JetBlue",
  "Hawaiian Airlines",
  "Lufthansa",
  "British Airways",
  "Air France",
  "Emirates",
  "Singapore Airlines",
  "Cathay Pacific",
  "Japan Airlines",
  "ANA",
  "Qantas",
  "Other",
] as const;

/** Dial codes for the phone country selector — every country/territory
 * libphonenumber-js knows about, US/Canada pinned first (primary service
 * area), the rest alphabetical by name. ISO codes match what the
 * flag-icons package expects (lowercased). */
export const COUNTRY_CODES: {
  iso: string;
  name: string;
  dial: string;
}[] = (() => {
  const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
  const pinned: CountryCode[] = ["US", "CA"];
  const all = getCountries()
    .filter((iso) => !pinned.includes(iso))
    .map((iso) => ({
      iso,
      name: regionNames.of(iso) ?? iso,
      dial: `+${getCountryCallingCode(iso)}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return [
    ...pinned.map((iso) => ({
      iso,
      name: regionNames.of(iso) ?? iso,
      dial: `+${getCountryCallingCode(iso)}`,
    })),
    ...all,
  ];
})();

export const BOOKING_TYPE_LABELS: Record<string, string> = {
  ONE_WAY: "One Way",
  ROUND_TRIP: "Round Trip",
  HOURLY: "Hourly",
  AIRPORT_TRANSFER: "Airport Transfer",
};

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  AWAITING_PAYMENT: "Awaiting Payment",
  CONFIRMED: "Confirmed",
  ASSIGNED: "Assigned",
  DRIVER_EN_ROUTE: "Driver En Route",
  PASSENGER_ON_BOARD: "Passenger On Board",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/** "OAK" is also inside "Oakland" and "Oak St", so it needs airport evidence. */
function looksLikeOakAirport(value: string): boolean {
  return (
    /\bairport\b/i.test(value) ||
    /^\s*oak\s*$/i.test(value) ||
    /\(oak\)/i.test(value) ||
    /\bearhart r(oa)?d\b.*\boakland\b/i.test(value) ||
    /\bterminal\s*[12]\b.*\boakland\b/i.test(value) ||
    /\b(oak|oakland)\b.*\b(t[12]|terminal\s*[12]|int['’]l)\b/i.test(value) ||
    /\b(oak|oakland)\s+(intl|international|terminal|arrivals|departures)\b/i.test(value) ||
    /\bOAK\b(?!\s+(ST|STREET|AVE|AVENUE|RD|ROAD|DR|DRIVE|LN|LANE|BLVD|CT|COURT|WAY|GROVE|PARK|HILL)\b)/.test(value)
  );
}

/** ZIP codes on each airport's property. Text with another ZIP is somewhere
 * else, however airport-like its name ("Hotel Nova SFO", "Park SFO"). */
const AIRPORT_ZIPS: Record<(typeof AIRPORTS)[number]["code"], string[]> = {
  SFO: ["94128", "94030"],
  OAK: ["94621", "94614"],
  SJC: ["95110", "95131", "95050"],
};

/** Hotels share names and ZIPs with airports but don't pay the access fee. */
const LODGING =
  /\b(hotel|motel|inn|suites|hilton|hyatt|marriott|sheraton|westin|doubletree|aloft|courtyard|radisson|la quinta|best western|crowne plaza|travelodge)\b/i;

const AIRPORT_PATTERNS: Record<(typeof AIRPORTS)[number]["code"], RegExp[]> = {
  SFO: [
    /\bsfo(-?t\d)?\b/i,
    /san francisco (international|int['’]?l\.?) airport/i,
    /^san francisco airport\b/i,
    /\b(ca|california) 94128\b/i, // this ZIP is only the airport
  ],
  OAK: [/oak/i], // narrowed by looksLikeOakAirport
  SJC: [
    /\bsjc\b/i,
    /san jose (mineta|international airport|int['’]?l\.? airport)/i,
    /mineta san jose/i,
    /^san jose airport\b/i,
    /(^|,\s*)((16|17)\d\d )?airport (blvd|boulevard)\b[^,]*, san jose\b/i,
  ],
};

export function isAirportPlace(value: string): AirportCode | null {
  const text = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  // Only the place's own name, not a note typed after it.
  if (LODGING.test(text.split(",")[0])) return null;
  const zip = /\b(?:CA|California) (\d{5})\b/i.exec(text)?.[1];

  for (const { code } of AIRPORTS) {
    if (zip && !AIRPORT_ZIPS[code].includes(zip)) continue;
    if (!AIRPORT_PATTERNS[code].some((pattern) => pattern.test(text))) continue;
    if (code === "OAK" && !looksLikeOakAirport(text)) continue;
    return code;
  }

  // Elsewhere: the airport's own name, "(MIA)", or the bare code ("JFK airport").
  const words = plainWords(text);
  for (const { code, names } of OTHER_AIRPORTS) {
    const byCode = new RegExp(`\\(${code}\\)|^\\s*${code}(\\s+airport)?\\s*$`, "i").test(text);
    if (byCode || names.some((name) => ` ${words} `.includes(` ${plainWords(name)} `))) return code;
  }
  return null;
}

/** "O’Hare  Int'l, Austin-Bergstrom" → "o'hare int'l austin bergstrom" */
function plainWords(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .trim();
}
