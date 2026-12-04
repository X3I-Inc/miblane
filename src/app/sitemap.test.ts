import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("sitemap", () => {
  it("lists every destination page", async () => {
    const { default: sitemap } = await import("./sitemap");
    const { DESTINATIONS } = await import("@/lib/destinations");
    const urls = sitemap().map((entry) => entry.url);
    for (const d of DESTINATIONS) {
      expect(urls.some((u) => u.endsWith(`/destinations/${d.slug}`)), d.slug).toBe(true);
    }
  });
});
