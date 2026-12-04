import { describe, expect, it } from "vitest";
import { MIN_SUGGEST_CHARS, moveHighlight, shouldSuggest } from "./suggest";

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
