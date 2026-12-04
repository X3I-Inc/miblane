import { describe, expect, it } from "vitest";
import { isAirportPlace } from "./constants";

describe("isAirportPlace beyond the Bay Area", () => {
  it.each([
    ["Miami International Airport, 2100 NW 42nd Ave, Miami, FL 33142", "MIA"],
    ["Los Angeles International Airport (LAX), 1 World Way, Los Angeles, CA 90045", "LAX"],
    ["John F. Kennedy International Airport, Queens, NY 11430", "JFK"],
    ["LaGuardia Airport, Queens, NY 11371", "LGA"],
    ["Newark Liberty International Airport, Newark, NJ 07114", "EWR"],
    ["O'Hare International Airport, 10000 W O'Hare Ave, Chicago, IL 60666", "ORD"],
    ["Chicago Midway International Airport, Chicago, IL 60638", "MDW"],
    ["Dallas Fort Worth International Airport (DFW), TX 75261", "DFW"],
    ["Dallas Love Field, 8008 Herb Kelleher Way, Dallas, TX 75235", "DAL"],
    ["George Bush Intercontinental Airport, Houston, TX 77032", "IAH"],
    ["William P. Hobby Airport, Houston, TX 77061", "HOU"],
    ["Austin-Bergstrom International Airport, Austin, TX 78719", "AUS"],
    ["San Antonio International Airport, San Antonio, TX 78216", "SAT"],
    ["San Diego International Airport, San Diego, CA 92101", "SAN"],
    ["Orlando International Airport, Orlando, FL 32827", "MCO"],
    ["Nashville International Airport, Nashville, TN 37214", "BNA"],
    ["Monterey Regional Airport, Monterey, CA 93940", "MRY"],
    ["Hollywood Burbank Airport, Burbank, CA 91505", "BUR"],
    ["John Wayne Airport, Santa Ana, CA 92707", "SNA"],
    ["Fort Lauderdale-Hollywood International Airport, FL 33315", "FLL"],
    ["MIA", "MIA"],
    ["JFK airport", "JFK"],
  ])("%s is %s", (text, code) => {
    expect(isAirportPlace(text)).toBe(code);
  });

  it.each([
    "San Jose, CA",
    "San Diego, CA",
    "Miami Beach, FL 33139",
    "Hilton Miami Airport Blvd, Miami, FL 33126",
    "Orlando, FL",
    "Austin, TX",
    "1 Love Field Dr, Somewhere, TX",
    "Long Beach, CA",
  ])("%s is not an airport", (text) => {
    expect(isAirportPlace(text)).toBeNull();
  });

  it("still recognizes the Bay Area airports", () => {
    expect(isAirportPlace("San Francisco International Airport (SFO), San Francisco, CA 94128")).toBe("SFO");
    expect(isAirportPlace("Oakland International Airport (OAK), Oakland, CA")).toBe("OAK");
    expect(isAirportPlace("Oakland, CA")).toBeNull();
  });
});
