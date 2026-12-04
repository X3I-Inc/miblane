/**
 * The "Top destinations" cities: the nav menu, /destinations/[slug] pages and
 * the sitemap all read this list. Safe to import from the client.
 */

import type { AirportCode } from "./constants";

export interface Destination {
  slug: string;
  name: string;
  /** Two-letter state code, as in "Orlando, FL". */
  state: string;
  stateName: string;
  /** IANA zone the city's pickups are on. */
  timeZone: string;
  /** Downtown, for biasing address suggestions to the city. */
  center: { lat: number; lng: number };
  intro: string;
  /** Closest first. */
  airports: AirportCode[];
}

export const DESTINATIONS: Destination[] = [
  {
    slug: "austin",
    name: "Austin",
    state: "TX",
    stateName: "Texas",
    timeZone: "America/Chicago",
    center: { lat: 30.2672, lng: -97.7431 },
    intro:
      "From Congress Avenue boardrooms to festival weekends on the East Side, Austin moves fast. Your chauffeur tracks your flight into Austin-Bergstrom, knows which streets close for game day, and waits curbside so you never circle the block.",
    airports: ["AUS"],
  },
  {
    slug: "chicago",
    name: "Chicago",
    state: "IL",
    stateName: "Illinois",
    timeZone: "America/Chicago",
    center: { lat: 41.8781, lng: -87.6298 },
    intro:
      "Whether you land at O'Hare in a snowstorm or need a quiet ride between Loop meetings and a River North dinner, a MiB Lane chauffeur handles Chicago traffic while you take calls in a warm, spotless cabin.",
    airports: ["ORD", "MDW"],
  },
  {
    slug: "dallas",
    name: "Dallas",
    state: "TX",
    stateName: "Texas",
    timeZone: "America/Chicago",
    center: { lat: 32.7767, lng: -96.797 },
    intro:
      "Dallas spreads out, and the drive between DFW, Uptown and Las Colinas adds up. Book a fixed price up front and ride in a late-model sedan or SUV with a chauffeur who plans around the tollways for you.",
    airports: ["DFW", "DAL"],
  },
  {
    slug: "houston",
    name: "Houston",
    state: "TX",
    stateName: "Texas",
    timeZone: "America/Chicago",
    center: { lat: 29.7604, lng: -95.3698 },
    intro:
      "Energy Corridor site visits, Texas Medical Center appointments, a late arrival into Bush Intercontinental: in a city this large, a punctual chauffeur and a cool, quiet cabin make the day easier.",
    airports: ["IAH", "HOU"],
  },
  {
    slug: "los-angeles",
    name: "Los Angeles",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 34.0522, lng: -118.2437 },
    intro:
      "Studio lots in Burbank, a premiere in Hollywood, a meeting in Santa Monica, then back to LAX. Your chauffeur knows the freeways and the shortcuts, so you can spend the ride preparing instead of navigating.",
    airports: ["LAX", "BUR", "LGB", "SNA"],
  },
  {
    slug: "miami",
    name: "Miami",
    state: "FL",
    stateName: "Florida",
    timeZone: "America/New_York",
    center: { lat: 25.7617, lng: -80.1918 },
    intro:
      "Brickell offices, a cruise departure from PortMiami, dinner in South Beach: Miami runs on its own schedule. Your chauffeur meets you at MIA or Fort Lauderdale and keeps the cabin cool from curb to curb.",
    airports: ["MIA", "FLL"],
  },
  {
    slug: "monterey",
    name: "Monterey",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 36.6002, lng: -121.8947 },
    intro:
      "Car Week on the peninsula, a round at Pebble Beach, or a drive down from the Bay for a weekend on Cannery Row. We handle the winding roads and the parking so you arrive relaxed.",
    airports: ["MRY", "SJC"],
  },
  {
    slug: "napa",
    name: "Napa",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 38.2975, lng: -122.2869 },
    intro:
      "Spend the day tasting along Highway 29 and the Silverado Trail without anyone in your group needing to drive. Book by the hour and your chauffeur waits at every winery, then gets everyone home safely.",
    airports: ["STS", "SFO", "OAK"],
  },
  {
    slug: "nashville",
    name: "Nashville",
    state: "TN",
    stateName: "Tennessee",
    timeZone: "America/Chicago",
    center: { lat: 36.1627, lng: -86.7816 },
    intro:
      "Music Row meetings, a show at the Ryman, a group night out on Broadway: Nashville is better when nobody has to find parking. Your chauffeur meets you at BNA and is ready whenever the evening ends.",
    airports: ["BNA"],
  },
  {
    slug: "new-york",
    name: "New York",
    state: "NY",
    stateName: "New York",
    timeZone: "America/New_York",
    center: { lat: 40.7128, lng: -74.006 },
    intro:
      "JFK, LaGuardia or Newark into Midtown, back-to-back meetings downtown, an evening in Brooklyn. A dedicated chauffeur in New York means no hailing, no surge pricing and a quiet place to work between stops.",
    airports: ["JFK", "LGA", "EWR"],
  },
  {
    slug: "orlando",
    name: "Orlando",
    state: "FL",
    stateName: "Florida",
    timeZone: "America/New_York",
    center: { lat: 28.5383, lng: -81.3792 },
    intro:
      "Convention days on International Drive, a family trip to the parks, a transfer from MCO to your resort. Room for the whole group and the luggage, with a chauffeur who knows every hotel entrance in town.",
    airports: ["MCO", "SFB"],
  },
  {
    slug: "san-antonio",
    name: "San Antonio",
    state: "TX",
    stateName: "Texas",
    timeZone: "America/Chicago",
    center: { lat: 29.4241, lng: -98.4936 },
    intro:
      "From the River Walk hotels to a conference at the Henry B. Gonzalez center or a wedding in Hill Country, travel San Antonio in comfort with a chauffeur who is on time, every time.",
    airports: ["SAT"],
  },
  {
    slug: "san-diego",
    name: "San Diego",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 32.7157, lng: -117.1611 },
    intro:
      "Biotech campuses in Torrey Pines, a convention downtown, an evening in La Jolla. San Diego is spread along the coast, and a private chauffeur turns those miles into quiet time to work or unwind.",
    airports: ["SAN"],
  },
  {
    slug: "san-francisco",
    name: "San Francisco",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 37.7749, lng: -122.4194 },
    intro:
      "Our home city. From SFO arrivals to Financial District roadshows and dinners in Pacific Heights, MiB Lane chauffeurs know San Francisco's hills, one-way streets and hotel drop-off lanes by heart.",
    airports: ["SFO", "OAK", "SJC"],
  },
  {
    slug: "san-jose",
    name: "San Jose",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 37.3382, lng: -121.8863 },
    intro:
      "Silicon Valley runs on tight schedules. Move between campuses, investor meetings and SJC with a chauffeur who plans around 101 and 280 traffic and keeps Wi-Fi and chargers ready on board.",
    airports: ["SJC", "SFO", "OAK"],
  },
  {
    slug: "walnut-creek",
    name: "Walnut Creek",
    state: "CA",
    stateName: "California",
    timeZone: "America/Los_Angeles",
    center: { lat: 37.9101, lng: -122.0652 },
    intro:
      "East Bay mornings start early. Get to OAK or SFO without the parking hassle, or book an evening out at Broadway Plaza, with a chauffeur who knows the Caldecott and 680 at every hour.",
    airports: ["OAK", "SFO"],
  },
];

/** Search title and description for a city page. */
export function destinationMeta(d: Destination): { title: string; description: string } {
  return {
    title: `Car Service in ${d.name}, ${d.state} | MiB Lane`,
    description: `Premium chauffeured car service in ${d.name}, ${d.stateName}: airport transfers (${d.airports.join(", ")}), hourly chauffeurs and charter buses. Fixed prices, quoted instantly.`,
  };
}

export function getDestination(slug: string): Destination | null {
  return DESTINATIONS.find((d) => d.slug === slug) ?? null;
}
