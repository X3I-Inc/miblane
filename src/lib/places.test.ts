import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { resolvePlace } from "./places";
import { SERVICE_AREA_BOUNDS } from "./constants";

/** A Google place ID of the kind isFeatureId accepts. */
function featureId(seed: number): string {
  const bytes = Buffer.from(`ChIJ${"A".repeat(23)}`, "base64url");
  bytes[5] = seed;
  bytes[11] = 0x11;
  return bytes.toString("base64url");
}

const MIAMI_ID = featureId(1);
const MIA_ID = featureId(2);

const miamiComponents = [
  { longText: "1 Ocean Drive", shortText: "1 Ocean Dr", types: ["route"] },
  { longText: "Miami Beach", shortText: "Miami Beach", types: ["locality"] },
  { longText: "Florida", shortText: "FL", types: ["administrative_area_level_1"] },
  { longText: "United States", shortText: "US", types: ["country"] },
];

const miamiDetails = {
  id: MIAMI_ID,
  displayName: { text: "1 Ocean Dr" },
  formattedAddress: "1 Ocean Dr, Miami Beach, FL 33139",
  addressComponents: miamiComponents,
  location: { latitude: 25.77, longitude: -80.13 },
  types: ["street_address"],
  timeZone: { id: "America/New_York" },
};

const miamiGeocode = {
  place_id: MIAMI_ID,
  formatted_address: "1 Ocean Dr, Miami Beach, FL 33139, USA",
  address_components: miamiComponents.map((c) => ({
    long_name: c.longText,
    short_name: c.shortText,
    types: c.types,
  })),
  geometry: { location: { lat: 25.77, lng: -80.13 } },
  types: ["street_address"],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

interface Handlers {
  details?: (id: string) => Response;
  geocode?: (url: URL) => Response;
  search?: (body: Record<string, unknown>) => Response;
}

const requests: { url: string; body?: string }[] = [];

function mockGoogle(h: Handlers) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input);
      requests.push({ url: input, body: init?.body as string | undefined });
      if (url.pathname.startsWith("/v1/places/") && h.details) {
        return h.details(decodeURIComponent(url.pathname.slice("/v1/places/".length)));
      }
      if (url.pathname.endsWith("/geocode/json") && h.geocode) return h.geocode(url);
      if (url.pathname === "/v1/places:searchText" && h.search) {
        return h.search(JSON.parse(init!.body as string));
      }
      throw new Error(`Unexpected request in test: ${input}`);
    }),
  );
}

/** Proves no lookup was biased towards the Bay Area. */
function expectNoBayAreaBias() {
  const { south, west, north, east } = SERVICE_AREA_BOUNDS;
  for (const { url, body } of requests) {
    const params = new URL(url).searchParams;
    expect(params.get("bounds"), url).not.toBe(`${south},${west}|${north},${east}`);
    if (body) expect(JSON.parse(body).locationBias?.rectangle?.low?.latitude).not.toBe(south);
  }
}

beforeEach(() => {
  requests.length = 0;
  vi.stubEnv("GOOGLE_MAPS_SERVER_API_KEY", "test-key-not-real");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("resolvePlace outside the Bay Area", () => {
  it("takes a picked Miami place and its own time zone", async () => {
    mockGoogle({ details: () => json(miamiDetails) });
    const place = await resolvePlace({ placeId: MIAMI_ID, text: "1 Ocean Dr, Miami Beach" });
    expect(place.address).toContain("Miami Beach, FL");
    expect(place.timeZone).toBe("America/New_York");
    expect(place.isAirport).toBe(false);
    expect(place.checks).toEqual([]);
  });

  it("falls back to the state's zone when Places is down", async () => {
    mockGoogle({
      details: () => json({ error: { status: "UNAVAILABLE" } }, 503),
      geocode: () => json({ status: "OK", results: [miamiGeocode] }),
    });
    const place = await resolvePlace({ placeId: MIAMI_ID, text: "1 Ocean Dr" });
    expect(place.timeZone).toBe("America/New_York");
    expect(place.checks).toContain("fallback");
  });

  it("looks typed text up nationwide, not just around San Francisco", async () => {
    mockGoogle({
      geocode: () => json({ status: "OK", results: [miamiGeocode] }),
      details: () => json(miamiDetails),
    });
    const place = await resolvePlace({ text: "1 Ocean Dr, Miami Beach", typed: true });
    expect(place.timeZone).toBe("America/New_York");
    const geocode = new URL(requests.find((r) => r.url.includes("/geocode/"))!.url);
    expect(geocode.searchParams.get("components")).toBe("country:US");
    expect(geocode.searchParams.has("bounds")).toBe(false);
    expectNoBayAreaBias();
  });

  it("searches text nationwide when Geocoding is down", async () => {
    mockGoogle({
      geocode: () => json({ status: "OVER_QUERY_LIMIT" }),
      search: () => json({ places: [miamiDetails] }),
      details: () => json(miamiDetails),
    });
    const place = await resolvePlace({ text: "1 Ocean Dr, Miami Beach", typed: true });
    expect(place.timeZone).toBe("America/New_York");
    const search = requests.find((r) => r.url.includes("searchText"))!;
    const body = JSON.parse(search.body!);
    expect(body.regionCode).toBe("US");
    expect(body.locationBias).toBeUndefined();
    expectNoBayAreaBias();
  });

  it("spots Miami's airport", async () => {
    mockGoogle({
      details: () =>
        json({
          ...miamiDetails,
          id: MIA_ID,
          displayName: { text: "Miami International Airport" },
          formattedAddress: "2100 NW 42nd Ave, Miami, FL 33142",
          types: ["airport"],
        }),
    });
    const place = await resolvePlace({ placeId: MIA_ID, text: "Miami International Airport" });
    expect(place.isAirport).toBe(true);
  });

  it("turns a bare airport code into that airport", async () => {
    mockGoogle({
      geocode: () => json({ status: "OK", results: [{ ...miamiGeocode, types: ["airport"] }] }),
      details: () => json(miamiDetails),
    });
    await resolvePlace({ text: "MIA", typed: true });
    const geocode = new URL(requests.find((r) => r.url.includes("/geocode/"))!.url);
    expect(geocode.searchParams.get("address")).toMatch(/^Miami International Airport/);
  });

  it("keeps the zone of an unverified address when Google has no key", async () => {
    vi.stubEnv("GOOGLE_MAPS_SERVER_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "");
    const place = await resolvePlace({ text: "1 Ocean Dr, Miami Beach, FL 33139", typed: true });
    expect(place.checks).toEqual(["unverified"]);
    expect(place.timeZone).toBe("America/New_York");
  });
});
