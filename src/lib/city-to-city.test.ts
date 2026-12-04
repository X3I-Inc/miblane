import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

// env.ts imports "server-only", which throws outside a React Server Component.
vi.mock("server-only", () => ({}));

import { DEEP_DIVE, SERVICE_SLUGS, getService } from "./services-content";
import { NAV } from "@/components/site/navbar";
import sitemap from "@/app/sitemap";

const SLUG = "city-to-city";
const publicFile = (p: string) => path.join(__dirname, "../../public", p);

describe("City-to-City Rides service", () => {
  const service = getService(SLUG);

  it("has a services-content entry with every required field filled", () => {
    expect(service).not.toBeNull();
    const s = service!;
    expect(s.title).toBe("City-to-City Rides");
    for (const field of [
      s.eyebrow,
      s.metaTitle,
      s.metaDescription,
      s.heroHeadline,
      s.heroIntro,
      s.heroImageAlt,
      s.overviewImageAlt,
    ]) {
      expect(field.trim()).not.toBe("");
    }
    expect(s.overview.length).toBeGreaterThanOrEqual(2);
    expect(s.benefits).toHaveLength(4);
    expect(s.features.length).toBeGreaterThanOrEqual(6);
    expect(s.steps).toHaveLength(3);
    expect(s.idealFor.length).toBeGreaterThanOrEqual(4);
    expect(s.faqs.length).toBeGreaterThanOrEqual(3);
    expect(s.cta).toBe("Book Now");
  });

  it("is about long-distance rides between cities, not in-town hops", () => {
    const copy = JSON.stringify(service).toLowerCase();
    for (const city of ["los angeles", "sacramento", "lake tahoe"]) {
      expect(copy).toContain(city);
    }
    expect(copy).toContain("by the hour");
    expect(copy).toContain("one way");
  });

  it("uses a photo hero and images that already exist in public/", () => {
    const s = service!;
    expect(s.heroImage).toBeTruthy();
    for (const img of [s.heroImage, s.overviewImage, s.showcase?.image]) {
      if (img) expect(existsSync(publicFile(img)), img).toBe(true);
    }
  });

  it("only uses benefit icons the service page knows how to render", () => {
    const known = [
      "plane", "clock", "users", "wallet", "briefcase", "lock", "luggage",
      "calendar", "sparkles", "map", "route", "grape", "gem", "award",
      "shield", "snowflake",
    ];
    for (const b of service!.benefits) expect(known).toContain(b.icon);
  });

  it("has deep-dive prose", () => {
    expect(DEEP_DIVE[SLUG]?.blocks.length).toBeGreaterThanOrEqual(3);
  });

  it("keeps the existing Innercity & Intercity service", () => {
    expect(SERVICE_SLUGS).toContain("innercity-intercity");
  });

  it("is listed under Our services in the navbar", () => {
    const services = NAV.find((n) => n.label === "Our services");
    expect(services?.children).toContainEqual({
      label: "City-to-City Rides",
      href: `/services/${SLUG}`,
    });
  });

  it("is included in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith(`/services/${SLUG}`))).toBe(true);
  });
});
