import { describe, expect, it } from "vitest";
import { stateTimeZone, timeZoneFromAddress } from "./trip-time";

const STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );

describe("stateTimeZone", () => {
  it("names a zone for every state and DC", () => {
    for (const state of STATES) expect(stateTimeZone(state), state).toBeTruthy();
  });

  it("puts the destination states in the right zones", () => {
    expect(stateTimeZone("FL")).toBe("America/New_York");
    expect(stateTimeZone("NY")).toBe("America/New_York");
    expect(stateTimeZone("TX")).toBe("America/Chicago");
    expect(stateTimeZone("IL")).toBe("America/Chicago");
    expect(stateTimeZone("TN")).toBe("America/Chicago");
    expect(stateTimeZone("CA")).toBe("America/Los_Angeles");
    expect(stateTimeZone("ZZ")).toBeUndefined();
    expect(stateTimeZone(undefined)).toBeUndefined();
  });
});

describe("timeZoneFromAddress", () => {
  it("reads the state from typed address text", () => {
    expect(timeZoneFromAddress("1 Ocean Dr, Miami, FL 33139")).toBe("America/New_York");
    expect(timeZoneFromAddress("200 Congress Ave, Austin, TX 78701, USA")).toBe("America/Chicago");
    expect(timeZoneFromAddress("Union Square, San Francisco, CA")).toBe("America/Los_Angeles");
  });

  it("gives up when no state is named", () => {
    expect(timeZoneFromAddress("the big hotel downtown")).toBeUndefined();
  });
});
