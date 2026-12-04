import { describe, expect, it } from "vitest";
import { SF_TIME_ZONE } from "./utils";

describe("test setup", () => {
  it("runs and resolves @/ imports", () => {
    expect(SF_TIME_ZONE).toBe("America/Los_Angeles");
  });
});
