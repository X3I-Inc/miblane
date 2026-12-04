import { describe, expect, it } from "vitest";
import {
  MIN_SUGGEST_CHARS,
  mergeSuggestions,
  moveHighlight,
  namesOtherState,
  shouldSuggest,
} from "./suggest";

describe("shouldSuggest", () => {
  it("waits for three characters", () => {
    expect(MIN_SUGGEST_CHARS).toBe(3);
    expect(shouldSuggest("")).toBe(false);
    expect(shouldSuggest("S")).toBe(false);
    expect(shouldSuggest("SF")).toBe(false);
    expect(shouldSuggest("SFO")).toBe(true);
    expect(shouldSuggest("1 Market St")).toBe(true);
  });

  it("doesn't count spaces", () => {
    expect(shouldSuggest("   ")).toBe(false);
    expect(shouldSuggest(" SF ")).toBe(false);
  });
});

describe("moveHighlight", () => {
  it("starts at the top going down and at the bottom going up", () => {
    expect(moveHighlight(-1, 5, 1)).toBe(0);
    expect(moveHighlight(-1, 5, -1)).toBe(4);
  });

  it("wraps around", () => {
    expect(moveHighlight(4, 5, 1)).toBe(0);
    expect(moveHighlight(0, 5, -1)).toBe(4);
    expect(moveHighlight(2, 5, 1)).toBe(3);
  });

  it("has nothing to highlight in an empty list", () => {
    expect(moveHighlight(-1, 0, 1)).toBe(-1);
    expect(moveHighlight(3, 0, -1)).toBe(-1);
  });
});

describe("namesOtherState", () => {
  it("spots another state by name or capital code", () => {
    expect(namesOtherState("Louisville, KY", "NY")).toBe(true);
    expect(namesOtherState("123 Main St, Louisville KY 40209", "NY")).toBe(true);
    expect(namesOtherState("atlantic city new jersey", "NY")).toBe(true);
    expect(namesOtherState("Miami Beach Florida", "NY")).toBe(true);
  });

  it("ignores the page's own state and ordinary words", () => {
    expect(namesOtherState("JFK airport, NY", "NY")).toBe(false);
    expect(namesOtherState("Brooklyn new york", "NY")).toBe(false);
    expect(namesOtherState("sdf", "NY")).toBe(false);
    expect(namesOtherState("hotel in midtown", "NY")).toBe(false);
    expect(namesOtherState("me and or ok", "NY")).toBe(false);
  });

  it("doesn't read a state inside a longer state name", () => {
    expect(namesOtherState("Charleston West Virginia", "VA")).toBe(true);
    expect(namesOtherState("Little Rock Arkansas", "AR")).toBe(false);
  });
});

describe("mergeSuggestions", () => {
  const p = (id: string) => ({ place_id: id });
  it("keeps local results first and drops repeats", () => {
    expect(mergeSuggestions([p("a"), p("b")], [p("b"), p("c"), p("d")]).map((x) => x.place_id)).toEqual([
      "a", "b", "c", "d",
    ]);
  });
  it("stops at five", () => {
    expect(mergeSuggestions([p("1"), p("2")], [p("3"), p("4"), p("5"), p("6")])).toHaveLength(5);
  });
});
