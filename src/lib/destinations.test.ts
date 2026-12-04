import { describe, expect, it } from "vitest";
import { DESTINATIONS, destinationMeta, getDestination } from "./destinations";
import { US_AIRPORTS } from "./constants";
import { isTimeZone, stateTimeZone } from "./trip-time";

const EXPECTED = [
  "Austin, TX",
  "Chicago, IL",
  "Dallas, TX",
  "Houston, TX",
  "Los Angeles, CA",
  "Miami, FL",
  "Monterey, CA",
  "Napa, CA",
  "Nashville, TN",
  "New York, NY",
  "Orlando, FL",
  "San Antonio, TX",
  "San Diego, CA",
  "San Francisco, CA",
  "San Jose, CA",
  "Walnut Creek, CA",
];

describe("destinations", () => {
  it("lists the sixteen cities in alphabetical order", () => {
    expect(DESTINATIONS.map((d) => `${d.name}, ${d.state}`)).toEqual(EXPECTED);
  });

  it("has unique, URL-safe slugs", () => {
    const slugs = DESTINATIONS.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it("uses a valid IANA zone that matches the city's state", () => {
    for (const d of DESTINATIONS) {
      expect(isTimeZone(d.timeZone), d.slug).toBe(true);
      expect(d.timeZone, d.slug).toBe(stateTimeZone(d.state));
    }
  });

  it("centers each city inside the contiguous US", () => {
    for (const { center, slug } of DESTINATIONS) {
      expect(center.lat, slug).toBeGreaterThan(24);
      expect(center.lat, slug).toBeLessThan(50);
      expect(center.lng, slug).toBeGreaterThan(-125);
      expect(center.lng, slug).toBeLessThan(-66);
    }
  });

  it("has original intro copy and known nearby airports", () => {
    const codes = new Set(US_AIRPORTS.map((a) => a.code));
    for (const d of DESTINATIONS) {
      expect(d.intro.length, d.slug).toBeGreaterThan(80);
      expect(d.airports.length, d.slug).toBeGreaterThan(0);
      for (const code of d.airports) expect(codes.has(code), `${d.slug} ${code}`).toBe(true);
    }
  });

  it("titles each page for search", () => {
    const orlando = getDestination("orlando")!;
    const meta = destinationMeta(orlando);
    expect(meta.title).toBe("Car Service in Orlando, FL | MiB Lane");
    expect(meta.description).toContain("Orlando, Florida");
    expect(meta.description.length).toBeLessThanOrEqual(200);
  });

  it("finds a city by slug", () => {
    expect(getDestination("orlando")?.name).toBe("Orlando");
    expect(getDestination("nowhere")).toBeNull();
  });
});
