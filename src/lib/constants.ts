/**
 * MiB Lane service area — Bay Area only.
 * Used for autocomplete biasing, validation, and marketing copy.
 */

import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js";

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

/** Display label for each standard (non-bus) vehicle class, used to group
 * the /book vehicle picker into one card per class instead of one per
 * individual vehicle. */
export const CHAUFFEUR_CLASS_LABELS: Record<string, string> = {
  SEDAN: "Premium Sedan",
  SUV: "Premium SUV",
  SPRINTER: "Sprinter Van",
  EXECUTIVE_SPRINTER: "First Class",
};

/** Fixed display order for the /book class cards — Sedan, SUV, First
 * Class, Sprinter Van — not sorted by price. */
export const CHAUFFEUR_CLASS_ORDER = [
  "SEDAN",
  "SUV",
  "EXECUTIVE_SPRINTER",
  "SPRINTER",
];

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

export type AirportCode = (typeof AIRPORTS)[number]["code"];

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

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export function isAirportPlace(value: string): AirportCode | null {
  const upper = value.toUpperCase();
  for (const a of AIRPORTS) {
    if (upper.includes(a.code) || upper.includes(a.name.toUpperCase())) {
      return a.code;
    }
  }
  return null;
}
