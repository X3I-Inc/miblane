import { describe, expect, it } from "vitest";
import { emptyDraft, type BookingDraft } from "./booking-draft";
import {
  joinDT,
  missingTripDetail,
  quotableDraft,
  returnAfterPickupMove,
  splitDT,
  tripTimeError,
  unpickedPlace,
} from "./trip-form";

const LA = "America/Los_Angeles";
const NOW = new Date("2026-12-04T18:00:00Z"); // 10:00 in San Francisco

function draft(patch: Partial<BookingDraft> = {}): BookingDraft {
  return {
    ...emptyDraft(),
    pickupAddress: "SFO",
    pickupPlaceId: "p1",
    dropoffAddress: "Palo Alto",
    dropoffPlaceId: "d1",
    pickupAt: "2026-12-10T09:00",
    ...patch,
  };
}

describe("splitDT / joinDT", () => {
  it("splits a wall time and joins it back", () => {
    expect(splitDT("2026-12-10T09:30")).toEqual({ date: "2026-12-10", time: "09:30" });
    expect(joinDT("2026-12-10", "09:30")).toBe("2026-12-10T09:30");
  });
  it("defaults the time to noon and needs a date", () => {
    expect(joinDT("2026-12-10", "")).toBe("2026-12-10T12:00");
    expect(joinDT("", "09:30")).toBe("");
    expect(splitDT("")).toEqual({ date: "", time: "" });
  });
});

describe("returnAfterPickupMove", () => {
  it("leaves a return that is still after the pickup", () => {
    expect(returnAfterPickupMove("2026-12-10T09:00", "2026-12-10T10:00", "2026-12-12T18:00")).toBe(
      "2026-12-12T18:00",
    );
  });
  it("keeps the return's time and days after the pickup when overtaken", () => {
    expect(returnAfterPickupMove("2026-12-10T09:00", "2026-12-14T09:00", "2026-12-12T18:00")).toBe(
      "2026-12-16T18:00",
    );
  });
  it("moves a same-day return a day later if its time is not after the pickup", () => {
    expect(returnAfterPickupMove("2026-12-10T09:00", "2026-12-10T19:00", "2026-12-10T18:00")).toBe(
      "2026-12-11T18:00",
    );
  });
});

describe("missingTripDetail", () => {
  it("accepts a complete one-way trip", () => {
    expect(missingTripDetail(draft())).toBeNull();
  });
  it("asks for each missing piece in order", () => {
    expect(missingTripDetail(draft({ pickupAddress: " " }))).toBe("Please enter a pickup location.");
    expect(missingTripDetail(draft({ dropoffAddress: "" }))).toBe("Please enter a drop-off location.");
    expect(missingTripDetail(draft({ pickupAt: "" }))).toBe("Please choose a pickup date and time.");
  });
  it("needs no drop-off for hourly", () => {
    expect(missingTripDetail(draft({ type: "HOURLY", dropoffAddress: "" }))).toBeNull();
  });
  it("needs a return for a round trip", () => {
    expect(missingTripDetail(draft({ type: "ROUND_TRIP" }))).toBe(
      "Please choose a return date and time.",
    );
    expect(missingTripDetail(draft({ type: "ROUND_TRIP", returnAt: "2026-12-11T09:00" }))).toBeNull();
  });
});

describe("tripTimeError", () => {
  const zones = { pickup: LA, dropoff: LA };
  it("accepts a pickup far enough ahead", () => {
    expect(tripTimeError(draft(), zones, NOW)).toBeNull();
  });
  it("rejects a pickup inside the advance window, in the pickup's zone", () => {
    expect(tripTimeError(draft({ pickupAt: "2026-12-04T14:00" }), zones, NOW)).toMatch(
      /at least 6 hours in advance/,
    );
    expect(tripTimeError(draft({ pickupAt: "2026-12-04T17:00" }), zones, NOW)).toBeNull();
  });
  it("rejects a pickup time skipped by a clock change", () => {
    expect(tripTimeError(draft({ pickupAt: "2027-03-14T02:30" }), zones, NOW)).toMatch(
      /doesn't exist there/,
    );
  });
  it("rejects a return that isn't after the pickup", () => {
    const d = draft({ type: "ROUND_TRIP", returnAt: "2026-12-10T08:00" });
    expect(tripTimeError(d, zones, NOW)).toBe("Return date/time must be after pickup.");
  });
  it("leaves the check to the server until a zone is known", () => {
    expect(tripTimeError(draft({ pickupAt: "2026-12-04T11:00" }), {}, NOW)).toBeNull();
  });
});

describe("unpickedPlace", () => {
  const never = () => false;
  it("is null when both places were picked", () => {
    expect(unpickedPlace(draft(), never)).toBeNull();
  });
  it("names a typed pickup or drop-off", () => {
    expect(unpickedPlace(draft({ pickupPlaceId: undefined }), never)).toEqual({
      which: "pickup",
      text: "SFO",
    });
    expect(unpickedPlace(draft({ dropoffPlaceId: undefined }), never)).toEqual({
      which: "drop-off",
      text: "Palo Alto",
    });
  });
  it("ignores the drop-off for hourly and typed text that may go as typed", () => {
    expect(unpickedPlace(draft({ type: "HOURLY", dropoffPlaceId: undefined }), never)).toBeNull();
    expect(unpickedPlace(draft({ pickupPlaceId: undefined }), (t) => t === "SFO")).toBeNull();
  });
});

describe("quotableDraft", () => {
  it("marks typed places only when one was not picked", () => {
    expect(quotableDraft(draft({ typedPlaces: true })).typedPlaces).toBe(false);
    expect(quotableDraft(draft({ pickupPlaceId: undefined })).typedPlaces).toBe(true);
    expect(quotableDraft(draft({ type: "HOURLY", dropoffPlaceId: undefined })).typedPlaces).toBe(
      false,
    );
  });
});
