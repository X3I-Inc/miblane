import { describe, expect, it } from "vitest";
import { searchBounds } from "./geo-bias";
import { SERVICE_AREA_BOUNDS } from "./constants";

describe("searchBounds", () => {
  it("has no regional bias by default, so no city is hidden", () => {
    expect(searchBounds()).toBeNull();
    expect(searchBounds(undefined)).toBeNull();
  });

  it("boxes the city page's center", () => {
    const miami = { lat: 25.7617, lng: -80.1918 };
    const box = searchBounds(miami)!;
    expect(box.south).toBeLessThan(miami.lat);
    expect(box.north).toBeGreaterThan(miami.lat);
    expect(box.west).toBeLessThan(miami.lng);
    expect(box.east).toBeGreaterThan(miami.lng);
    // Roughly a metro area: tens of miles, not a state.
    expect(box.north - box.south).toBeGreaterThan(0.5);
    expect(box.north - box.south).toBeLessThan(2);
    // Nowhere near the Bay Area box.
    expect(box.west).toBeGreaterThan(SERVICE_AREA_BOUNDS.east);
  });

  it("widens longitude with latitude so the box stays about square", () => {
    const south = searchBounds({ lat: 25, lng: -80 })!;
    const north = searchBounds({ lat: 41, lng: -87 })!;
    expect(north.east - north.west).toBeGreaterThan(south.east - south.west);
  });
});
