import { describe, expect, it } from "vitest";
import { MIN_SUGGEST_CHARS, shouldSuggest } from "./suggest";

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
